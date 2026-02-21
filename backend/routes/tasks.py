"""Task CRUD API routes for SmartTask AI."""

from __future__ import annotations

from datetime import datetime
import csv
import io
from dateparser import parse as parse_datetime
from typing import Any, Dict, Optional

from flask import Blueprint, jsonify, request

from database import db
from models import Task
from services.google_calendar_service import add_task_to_calendar, delete_calendar_event


bp = Blueprint("tasks", __name__)

ALLOWED_STATUSES = {"pending", "completed", "cancelled"}
ALLOWED_PRIORITIES = {"low", "normal", "high"}
ALLOWED_TASK_TYPES = {
	"call", "meeting", "conference", "visit", "dinner", 
	"lunch", "email", "work", "personal", "shopping", 
	"travel", "health", "other"
}


def _parse_datetime(value: Any) -> Optional[datetime]:
	"""Parse datetime value from ISO string; return None when invalid/missing."""
	if value is None or value == "":
		return None
	if isinstance(value, datetime):
		return value
	if isinstance(value, str):
		try:
			return datetime.fromisoformat(value)
		except ValueError:
			return None
	return None


def _parse_datetime_flexible(value: Any) -> Optional[datetime]:
	"""Parse datetime from ISO or human-friendly strings."""
	if value is None or value == "":
		return None
	if isinstance(value, datetime):
		return value
	if isinstance(value, str):
		parsed = _parse_datetime(value)
		if parsed:
			return parsed
		try:
			return parse_datetime(value)
		except (TypeError, ValueError):
			return None
	return None


@bp.route("/tasks", methods=["GET"])
def list_tasks() -> Any:
	"""List tasks for default_user with optional status, priority, and date filters."""
	try:
		query = Task.query.filter_by(user_id="default_user")

		status = request.args.get("status", type=str)
		priority = request.args.get("priority", type=str)
		date_value = request.args.get("date", type=str)

		if status:
			lowered_status = status.lower().strip()
			if lowered_status not in ALLOWED_STATUSES:
				return jsonify({"error": "Invalid status filter."}), 400
			query = query.filter(Task.status == lowered_status)

		if priority:
			lowered_priority = priority.lower().strip()
			if lowered_priority not in ALLOWED_PRIORITIES:
				return jsonify({"error": "Invalid priority filter."}), 400
			query = query.filter(Task.priority == lowered_priority)

		if date_value:
			try:
				requested_date = datetime.fromisoformat(date_value).date()
			except ValueError:
				return jsonify({"error": "Invalid date filter. Use YYYY-MM-DD."}), 400
			query = query.filter(db.func.date(Task.datetime) == requested_date.isoformat())

		tasks = query.order_by(Task.datetime.asc(), Task.created_at.desc()).all()
		return jsonify([task.to_dict() for task in tasks]), 200
	except Exception as exc:
		return jsonify({"error": f"Internal server error: {exc}"}), 500


@bp.route("/tasks/<int:task_id>", methods=["GET"])
def get_task(task_id: int) -> Any:
	"""Get a single task by ID."""
	try:
		task = Task.query.get(task_id)
		if task is None:
			return jsonify({"error": "Task not found."}), 404
		return jsonify(task.to_dict()), 200
	except Exception as exc:
		return jsonify({"error": f"Internal server error: {exc}"}), 500


@bp.route("/tasks", methods=["POST"])
def create_task() -> Any:
	"""Create a new task from request JSON payload."""
	payload: Dict[str, Any] = request.get_json(silent=True) or {}

	description = str(payload.get("description", "")).strip()
	if not description:
		return jsonify({"error": "Field 'description' is required."}), 400

	status = str(payload.get("status", "pending")).strip().lower()
	if status not in ALLOWED_STATUSES:
		return jsonify({"error": "Invalid status value."}), 400

	priority = str(payload.get("priority", "normal")).strip().lower()
	if priority not in ALLOWED_PRIORITIES:
		return jsonify({"error": "Invalid priority value."}), 400

	task_type = str(payload.get("task_type", "other")).strip().lower()
	if task_type not in ALLOWED_TASK_TYPES:
		return jsonify({"error": "Invalid task_type value."}), 400

	email_reminder = payload.get("email_reminder", False)
	if not isinstance(email_reminder, bool):
		email_reminder = str(email_reminder).lower() in ("true", "1", "yes")

	email_address = str(payload.get("email_address", "")).strip() or None

	task_datetime = _parse_datetime(payload.get("datetime"))
	if payload.get("datetime") is not None and task_datetime is None:
		return jsonify({"error": "Invalid datetime format. Use ISO format."}), 400
	if payload.get("datetime") is None and task_datetime is None:
		task_datetime = datetime.now()

	completed_at = _parse_datetime(payload.get("completed_at"))
	if payload.get("completed_at") is not None and completed_at is None:
		return jsonify({"error": "Invalid completed_at format. Use ISO format."}), 400

	try:
		task = Task(
			user_id=str(payload.get("user_id", "default_user")).strip() or "default_user",
			description=description,
			action=payload.get("action"),
			datetime=task_datetime,
			completed_at=completed_at,
			priority=priority,
			status=status,
			category=payload.get("category"),
			task_type=task_type,
			people=payload.get("people"),
			location=payload.get("location"),
			notes=payload.get("notes"),
			confidence=float(payload.get("confidence", 0.0) or 0.0),
			email_reminder=email_reminder,
			email_address=email_address,
		)
		db.session.add(task)
		db.session.commit()
		
		# Sync to Google Calendar
		if not description.startswith("[DEMO]"):
			gc_result = add_task_to_calendar(
				task_title=description,
				task_description=payload.get("notes") or f"Priority: {priority}",
				task_datetime=task_datetime,
				task_id=task.id,
			)
			if gc_result.get("success"):
				task.google_calendar_event_id = gc_result.get("event_id")
				db.session.commit()
		
		return jsonify(task.to_dict()), 201
	except Exception as exc:
		db.session.rollback()
		return jsonify({"error": f"Internal server error: {exc}"}), 500


@bp.route("/tasks/import-csv", methods=["POST"])
def import_tasks_csv() -> Any:
	"""Import tasks from a CSV file for the given user."""
	if "file" not in request.files:
		return jsonify({"error": "CSV file is required (field name: file)."}), 400

	file = request.files["file"]
	if not file or file.filename == "":
		return jsonify({"error": "CSV file is required."}), 400

	user_id = str(request.form.get("user_id", "default_user")).strip() or "default_user"

	try:
		content = file.stream.read()
		text = content.decode("utf-8-sig")
		reader = csv.DictReader(io.StringIO(text))
		errors = []
		imported = 0

		for row_index, raw_row in enumerate(reader, start=2):
			row = {str(k or "").strip().lower(): (v or "").strip() for k, v in raw_row.items()}
			description = row.get("description") or row.get("task") or row.get("title") or row.get("name")
			if not description:
				errors.append({"row": row_index, "error": "Missing description"})
				continue

			priority = (row.get("priority") or "normal").lower()
			if priority not in ALLOWED_PRIORITIES:
				priority = "normal"

			status = (row.get("status") or "pending").lower()
			if status not in ALLOWED_STATUSES:
				status = "pending"

			task_type = (row.get("task_type") or row.get("type") or "other").lower()
			if task_type not in ALLOWED_TASK_TYPES:
				task_type = "other"

			datetime_value = row.get("datetime")
			if not datetime_value:
				date_value = row.get("date")
				time_value = row.get("time")
				if date_value or time_value:
					datetime_value = f"{date_value or ''} {time_value or ''}".strip()

			task_datetime = _parse_datetime_flexible(datetime_value)
			if task_datetime is None:
				task_datetime = datetime.now()

			people_value = row.get("people") or row.get("person") or ""
			people = [p.strip() for p in people_value.replace(";", ",").split(",") if p.strip()]

			email_reminder_raw = row.get("email_reminder") or row.get("reminder")
			email_reminder = str(email_reminder_raw).lower() in ("true", "1", "yes", "y")

			task = Task(
				user_id=user_id,
				description=description,
				action=row.get("action") or None,
				datetime=task_datetime,
				completed_at=None,
				priority=priority,
				status=status,
				category=row.get("category") or None,
				task_type=task_type,
				people=people,
				location=row.get("location") or None,
				notes=row.get("notes") or None,
				confidence=0.0,
				email_reminder=email_reminder,
				email_address=row.get("email_address") or None,
			)
			db.session.add(task)
			imported += 1

		db.session.commit()
		return jsonify({"imported": imported, "errors": errors}), 200
	except Exception as exc:
		db.session.rollback()
		return jsonify({"error": f"Internal server error: {exc}"}), 500


@bp.route("/tasks/<int:task_id>", methods=["PUT"])
def update_task(task_id: int) -> Any:
	"""Update an existing task with only fields present in payload."""
	payload: Dict[str, Any] = request.get_json(silent=True) or {}

	try:
		task = Task.query.get(task_id)
		if task is None:
			return jsonify({"error": "Task not found."}), 404

		if "description" in payload:
			description = str(payload.get("description", "")).strip()
			if not description:
				return jsonify({"error": "Field 'description' cannot be empty."}), 400
			task.description = description

		if "status" in payload:
			status = str(payload.get("status", "")).strip().lower()
			if status not in ALLOWED_STATUSES:
				return jsonify({"error": "Invalid status value."}), 400
			task.status = status

		if "priority" in payload:
			priority = str(payload.get("priority", "")).strip().lower()
			if priority not in ALLOWED_PRIORITIES:
				return jsonify({"error": "Invalid priority value."}), 400
			task.priority = priority

		if "task_type" in payload:
			task_type = str(payload.get("task_type", "")).strip().lower()
			if task_type not in ALLOWED_TASK_TYPES:
				return jsonify({"error": "Invalid task_type value."}), 400
			task.task_type = task_type

		if "datetime" in payload:
			if payload.get("datetime") is None:
				task.datetime = None
			else:
				parsed = _parse_datetime(payload.get("datetime"))
				if parsed is None:
					return jsonify({"error": "Invalid datetime format. Use ISO format."}), 400
				task.datetime = parsed

		if "completed_at" in payload:
			if payload.get("completed_at") is None:
				task.completed_at = None
			else:
				parsed = _parse_datetime(payload.get("completed_at"))
				if parsed is None:
					return jsonify({"error": "Invalid completed_at format. Use ISO format."}), 400
				task.completed_at = parsed

		for optional_field in ("user_id", "action", "category", "people", "location", "notes", "email_address"):
			if optional_field in payload:
				setattr(task, optional_field, payload.get(optional_field))

		if "email_reminder" in payload:
			email_reminder = payload.get("email_reminder")
			if not isinstance(email_reminder, bool):
				email_reminder = str(email_reminder).lower() in ("true", "1", "yes")
			task.email_reminder = email_reminder

		if "confidence" in payload:
			task.confidence = float(payload.get("confidence") or 0.0)

		task.updated_at = datetime.now()

		db.session.commit()
		return jsonify(task.to_dict()), 200
	except Exception as exc:
		db.session.rollback()
		return jsonify({"error": f"Internal server error: {exc}"}), 500


@bp.route("/tasks/<int:task_id>", methods=["DELETE"])
def delete_task(task_id: int) -> Any:
	"""Delete a task by ID."""
	try:
		task = Task.query.get(task_id)
		if task is None:
			return jsonify({"error": "Task not found."}), 404

		# Delete from Google Calendar if linked
		if task.google_calendar_event_id:
			delete_calendar_event(task.google_calendar_event_id)

		db.session.delete(task)
		db.session.commit()
		return "", 204
	except Exception as exc:
		db.session.rollback()
		return jsonify({"error": f"Internal server error: {exc}"}), 500


@bp.route("/tasks/<int:task_id>/complete", methods=["PATCH"])
def complete_task(task_id: int) -> Any:
	"""Mark a task as completed and timestamp completion."""
	try:
		task = Task.query.get(task_id)
		if task is None:
			return jsonify({"error": "Task not found."}), 404

		task.status = "completed"
		task.completed_at = datetime.now()
		task.updated_at = datetime.now()

		db.session.commit()
		return jsonify(task.to_dict()), 200
	except Exception as exc:
		db.session.rollback()
		return jsonify({"error": f"Internal server error: {exc}"}), 500
