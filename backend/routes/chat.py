"""Chat API routes for SmartTask AI.

Provides endpoints for processing user chat messages and retrieving recent
conversation history.
"""

from __future__ import annotations

from datetime import datetime
from typing import Any, Dict, Optional

from flask import Blueprint, jsonify, request
from sqlalchemy import or_

from database import db
from models import Conversation, Task
from services.conversation_manager import ConversationManager
from services.nlp_pipeline import NLPPipeline


bp = Blueprint("chat", __name__)

_nlp_pipeline: Optional[NLPPipeline] = None
_conversation_manager: Optional[ConversationManager] = None


def _get_nlp_pipeline() -> NLPPipeline:
	"""Return cached NLPPipeline instance (singleton-style)."""

	global _nlp_pipeline
	if _nlp_pipeline is None:
		_nlp_pipeline = NLPPipeline()
	return _nlp_pipeline


def _get_conversation_manager() -> ConversationManager:
	"""Return cached ConversationManager instance (singleton-style)."""

	global _conversation_manager
	if _conversation_manager is None:
		_conversation_manager = ConversationManager()
	return _conversation_manager


def _coerce_datetime(value: Any) -> Optional[datetime]:
	"""Convert datetime-like NLP value to `datetime` when possible."""

	if value is None:
		return None
	if isinstance(value, datetime):
		return value
	if isinstance(value, str):
		try:
			return datetime.fromisoformat(value)
		except ValueError:
			return None
	return None


def _serialize_entities(entities: Dict[str, Any]) -> Dict[str, Any]:
	"""Convert entity values to JSON-safe primitives for API/db storage."""
	if not isinstance(entities, dict):
		return {}

	serialized = dict(entities)
	value = serialized.get("datetime")
	if isinstance(value, datetime):
		serialized["datetime"] = value.isoformat()
	return serialized


@bp.route("/chat", methods=["POST"])
def chat() -> Any:
	"""Process one chat message and return assistant response.

	Request JSON:
		{"message": "...", "user_id": "optional"}

	Response JSON:
		{
		  "message": "bot response",
		  "entities": {...},
		  "task": {...} | null,
		  "intent": {...},
		  "confidence": 0.0-1.0
		}
	"""

	payload: Dict[str, Any] = request.get_json(silent=True) or {}
	message = str(payload.get("message", "")).strip()
	user_id = str(payload.get("user_id", "default_user")).strip() or "default_user"

	if not message:
		return jsonify({"error": "Message is required and cannot be empty."}), 400

	try:
		nlp_pipeline = _get_nlp_pipeline()
		nlp_result = nlp_pipeline.process(message)

		manager = _get_conversation_manager()
		manager_result = manager.handle_message(user_id, message, nlp_result)

		entities = _serialize_entities(nlp_result.get("entities", {}))
		intent = nlp_result.get("intent", {})
		intent_label = intent.get("label", "general_conversation")

		# Detect voice command intent
		voice_intent = nlp_pipeline.detect_voice_intent(message)
		if voice_intent != "create_task":
			intent_label = voice_intent

		created_task: Optional[Task] = None
		deleted_task_id: Optional[int] = None
		updated_task: Optional[Task] = None
		tasks_list: list[Task] = []
		response_message = manager_result.get("response", "")

		# Handle different intents
		if intent_label == "create_task":
			task_datetime = _coerce_datetime(entities.get("datetime")) or datetime.now()
			created_task = Task(
				user_id=user_id,
				description=entities.get("description") or message,
				action=entities.get("action"),
				datetime=task_datetime,
				priority=entities.get("priority") or "normal",
				task_type=entities.get("task_type") or "other",
				people=entities.get("people") or [],
				location=entities.get("location"),
				confidence=float(nlp_result.get("confidence", 0.0) or 0.0),
			)
			db.session.add(created_task)
			db.session.flush()
			response_message = f"✅ Task created: {created_task.description}"

		elif intent_label == "delete_task":
			# Extract task reference
			task_ref = nlp_pipeline.extract_task_reference(message)
			task_to_delete = None

			if task_ref.get("task_id"):
				task_to_delete = Task.query.filter_by(
					id=task_ref["task_id"], user_id=user_id
				).first()
			elif task_ref.get("descriptor") == "last":
				task_to_delete = (
					Task.query.filter_by(user_id=user_id)
					.order_by(Task.created_at.desc())
					.first()
				)
			elif task_ref.get("descriptor") in {"first", "recent"}:
				ordering = Task.created_at.asc() if task_ref.get("descriptor") == "first" else Task.created_at.desc()
				task_to_delete = (
					Task.query.filter_by(user_id=user_id)
					.order_by(ordering)
					.first()
				)
			else:
				base_query = Task.query.filter_by(user_id=user_id)
				query = base_query
				if task_ref.get("task_type"):
					query = query.filter(Task.task_type == task_ref["task_type"])
				if task_ref.get("description_hint"):
					hint = task_ref["description_hint"]
					search_term = f"%{hint[:30]}%"
					task_to_delete = query.filter(Task.description.ilike(search_term)).order_by(Task.created_at.desc()).first()

					if task_to_delete is None:
						hint_words = [word for word in hint.split() if len(word) >= 3 and not any(ch.isdigit() for ch in word)]
						if hint_words:
							word_filters = [Task.description.ilike(f"%{word}%") for word in hint_words[:3]]
							task_to_delete = query.filter(or_(*word_filters)).order_by(Task.created_at.desc()).first()

				if task_to_delete is None:
					task_to_delete = query.order_by(Task.created_at.desc()).first()

				if task_to_delete is None and task_ref.get("task_type"):
					task_to_delete = (
						base_query.filter_by(status="pending")
						.order_by(Task.created_at.desc())
						.first()
					)

				if task_to_delete is None:
					task_to_delete = base_query.order_by(Task.created_at.desc()).first()

			if task_to_delete:
				deleted_task_id = task_to_delete.id
				db.session.delete(task_to_delete)
				db.session.commit()
				response_message = f"🗑️ Task deleted: {task_to_delete.description}"
			else:
				response_message = "❌ Task not found. Try specifying the task name or number."

		elif intent_label == "update_task":
			# Extract task reference and update details
			task_ref = nlp_pipeline.extract_task_reference(message)
			task_to_update = None

			if task_ref.get("task_id"):
				task_to_update = Task.query.filter_by(
					id=task_ref["task_id"], user_id=user_id
				).first()
			elif task_ref.get("descriptor") == "last":
				task_to_update = (
					Task.query.filter_by(user_id=user_id)
					.order_by(Task.created_at.desc())
					.first()
				)
			elif task_ref.get("descriptor") in {"first", "recent"}:
				ordering = Task.created_at.asc() if task_ref.get("descriptor") == "first" else Task.created_at.desc()
				task_to_update = (
					Task.query.filter_by(user_id=user_id)
					.order_by(ordering)
					.first()
				)
			else:
				base_query = Task.query.filter_by(user_id=user_id)
				query = base_query
				if task_ref.get("task_type"):
					query = query.filter(Task.task_type == task_ref["task_type"])
				if task_ref.get("description_hint"):
					hint = task_ref["description_hint"]
					search_term = f"%{hint[:30]}%"
					task_to_update = query.filter(Task.description.ilike(search_term)).order_by(Task.created_at.desc()).first()

					if task_to_update is None:
						hint_words = [word for word in hint.split() if len(word) >= 3 and not any(ch.isdigit() for ch in word)]
						if hint_words:
							word_filters = [Task.description.ilike(f"%{word}%") for word in hint_words[:3]]
							task_to_update = query.filter(or_(*word_filters)).order_by(Task.created_at.desc()).first()

				if task_to_update is None:
					task_to_update = query.order_by(Task.created_at.desc()).first()

				if task_to_update is None and task_ref.get("task_type"):
					task_to_update = (
						base_query.filter_by(status="pending")
						.order_by(Task.created_at.desc())
						.first()
					)

				if task_to_update is None:
					task_to_update = base_query.order_by(Task.created_at.desc()).first()

			if task_to_update:
				# Update with extracted entities
				if entities.get("datetime"):
					task_to_update.datetime = _coerce_datetime(entities.get("datetime"))
				if entities.get("priority"):
					task_to_update.priority = entities.get("priority")
				if entities.get("action"):
					task_to_update.action = entities.get("action")

				updated_task = task_to_update
				db.session.commit()
				response_message = f"✏️ Task updated: {task_to_update.description}"
			else:
				response_message = "❌ Task not found. Try specifying the task name or number."

		elif intent_label == "view_schedule":
			# Get upcoming tasks
			from datetime import datetime as dt
			now = dt.now()
			tasks_list = (
				Task.query.filter_by(user_id=user_id, status="pending")
				.order_by(Task.datetime.asc())
				.limit(10)
				.all()
			)

			if tasks_list:
				task_descriptions = "\n".join(
					[f"• {t.description} ({t.task_type}) - {t.datetime or 'No date'}" for t in tasks_list]
				)
				response_message = f"📅 Your schedule:\n{task_descriptions}"
			else:
				response_message = "📭 No upcoming tasks scheduled."

		elif intent_label == "query_tasks":
			# Get recent tasks
			tasks_list = (
				Task.query.filter_by(user_id=user_id)
				.order_by(Task.created_at.desc())
				.limit(5)
				.all()
			)

			if tasks_list:
				task_descriptions = "\n".join(
					[f"• {t.description} ({t.status})" for t in tasks_list]
				)
				response_message = f"📋 Your recent tasks:\n{task_descriptions}"
			else:
				response_message = "📭 No tasks found."

		user_conversation = Conversation(
			user_id=user_id,
			role="user",
			content=message,
			task_id=created_task.id if created_task else None,
			entities=entities,
		)

		assistant_conversation = Conversation(
			user_id=user_id,
			role="assistant",
			content=response_message,
			task_id=created_task.id if created_task else None,
			entities=None,
		)

		db.session.add(user_conversation)
		db.session.add(assistant_conversation)
		db.session.commit()

		return (
			jsonify(
				{
					"message": response_message,
					"entities": entities,
					"task": created_task.to_dict() if created_task else None,
					"deleted_task_id": deleted_task_id,
					"updated_task": updated_task.to_dict() if updated_task else None,
					"tasks": [t.to_dict() for t in tasks_list] if tasks_list else None,
					"intent": {"label": intent_label, "score": intent.get("score", 0.0)},
					"confidence": float(nlp_result.get("confidence", 0.0) or 0.0),
				}
			),
			200,
		)
	except Exception as exc:
		db.session.rollback()
		return jsonify({"error": f"Internal server error: {exc}"}), 500


@bp.route("/chat/history", methods=["GET"])
def chat_history() -> Any:
	"""Return the most recent 50 conversation messages, newest first."""

	try:
		user_id = str(request.args.get("user_id", "default_user")).strip() or "default_user"
		conversations = (
			Conversation.query.filter_by(user_id=user_id)
			.order_by(Conversation.timestamp.desc())
			.limit(50)
			.all()
		)
		return jsonify([conversation.to_dict() for conversation in conversations]), 200
	except Exception as exc:
		return jsonify({"error": f"Internal server error: {exc}"}), 500
