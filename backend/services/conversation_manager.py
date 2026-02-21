"""Conversation manager for SmartTask AI.

Coordinates multi-turn conversation behavior with lightweight context memory,
reference resolution, and intent-aware response generation.

Example:
	>>> manager = ConversationManager()
	>>> nlp = {
	...     "intent": {"label": "create_task", "score": 0.91},
	...     "entities": {
	...         "action": "call",
	...         "description": "Call mom tomorrow at 3pm",
	...         "datetime": "2026-02-22T15:00:00",
	...         "people": ["mom"],
	...         "priority": "high",
	...     },
	... }
	>>> manager.handle_message("u1", "Remind me to call mom tomorrow at 3", nlp)
	{'response': "✅ Got it! I've created a task: ...", ...}
"""

from __future__ import annotations

from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional


class ConversationManager:
	"""Manage conversational context and intent-based assistant responses.

	Context structure:
		{
		  "user_id": {
			"history": [{"user": "...", "bot": "...", "timestamp": "..."}],
			"last_task": {...},
			"last_action": "create"
		  }
		}
	"""

	def __init__(self) -> None:
		"""Initialize in-memory user context storage."""
		self.contexts: Dict[str, Dict[str, Any]] = {}

	def handle_message(
		self,
		user_id: str,
		message: str,
		nlp_result: Dict[str, Any],
	) -> Dict[str, Any]:
		"""Handle one user message with context-aware response generation.

		Steps:
		1) Get or create user context.
		2) Resolve references (it/that/this/the meeting/the task).
		3) Generate response based on extracted intent.
		4) Update per-user conversation history.

		Returns:
			Dictionary including response text and metadata.
		"""

		context = self.contexts.setdefault(
			user_id,
			{"history": [], "last_task": None, "last_action": None},
		)

		resolved_message = self.resolve_references(message, nlp_result, context)

		intent_data = nlp_result.get("intent", {}) if isinstance(nlp_result, dict) else {}
		intent = str(intent_data.get("label", "general_conversation"))

		response_text = self.generate_response(intent, nlp_result, context)

		history_entry = {
			"user": message,
			"bot": response_text,
			"timestamp": datetime.utcnow().isoformat(),
		}
		context["history"].append(history_entry)

		return {
			"user_id": user_id,
			"intent": intent,
			"resolved_message": resolved_message,
			"response": response_text,
			"context": context,
		}

	def resolve_references(
		self,
		message: str,
		nlp_result: Dict[str, Any],
		context: Dict[str, Any],
	) -> str:
		"""Resolve simple pronoun/task references using the last known task.

		Replaces tokens/phrases such as:
		- it
		- that
		- this
		- the meeting
		- the task

		with the last task description when available.
		"""

		_ = nlp_result
		if not message:
			return ""

		last_task = context.get("last_task") or {}
		last_description = str(last_task.get("description", "")).strip()
		if not last_description:
			return message

		lowered = message.lower()
		trigger_phrases = ["the meeting", "the task", " it ", " that ", " this "]

		has_reference = (
			"the meeting" in lowered
			or "the task" in lowered
			or lowered.startswith("it ")
			or lowered.endswith(" it")
			or " it " in lowered
			or lowered.startswith("that ")
			or lowered.endswith(" that")
			or " that " in lowered
			or lowered.startswith("this ")
			or lowered.endswith(" this")
			or " this " in lowered
		)

		if not has_reference:
			return message

		resolved = message
		replacements = {
			"the meeting": last_description,
			"the task": last_description,
			" it ": f" {last_description} ",
			" that ": f" {last_description} ",
			" this ": f" {last_description} ",
		}

		for source, target in replacements.items():
			resolved = resolved.replace(source, target)

		if resolved.lower().startswith("it "):
			resolved = f"{last_description} {resolved[3:]}".strip()
		if resolved.lower().startswith("that "):
			resolved = f"{last_description} {resolved[5:]}".strip()
		if resolved.lower().startswith("this "):
			resolved = f"{last_description} {resolved[5:]}".strip()

		if resolved.lower().endswith(" it"):
			resolved = resolved[:-3].rstrip() + f" {last_description}"
		if resolved.lower().endswith(" that"):
			resolved = resolved[:-5].rstrip() + f" {last_description}"
		if resolved.lower().endswith(" this"):
			resolved = resolved[:-5].rstrip() + f" {last_description}"

		return " ".join(resolved.split())

	def generate_response(
		self,
		intent: str,
		nlp_result: Dict[str, Any],
		context: Dict[str, Any],
	) -> str:
		"""Route message handling to the correct intent response builder."""

		if intent == "create_task":
			context["last_action"] = "create"
			return self.response_task_created(nlp_result, context)

		if intent == "query_tasks":
			context["last_action"] = "query"
			return (
				"📋 I can help you review your tasks. "
				"Would you like to see pending tasks, completed tasks, or tasks due soon?"
			)

		if intent == "update_task":
			context["last_action"] = "update"
			last_task = context.get("last_task")
			if last_task:
				return (
					"✏️ Sure — I can update your last task: "
					f"'{last_task.get('description', 'task')}'. "
					"Tell me what to change."
				)
			return "✏️ Sure — tell me which task you want to update and what should change."

		if intent == "general_conversation":
			context["last_action"] = "chat"
			return (
				"💬 I’m here to help with tasks, reminders, scheduling, and productivity insights. "
				"Try saying: 'Remind me to email Alex tomorrow morning.'"
			)

		context["last_action"] = "chat"
		return "🤖 I can help with creating, updating, and reviewing tasks."

	def response_task_created(
		self,
		nlp_result: Dict[str, Any],
		context: Dict[str, Any],
	) -> str:
		"""Build a rich confirmation message when a task is created.

		Includes:
		- Confirmation line
		- Action + description
		- Friendly datetime when available
		- People involved
		- Priority highlight when non-normal
		- Optional contextual insight
		"""

		entities = nlp_result.get("entities", {}) if isinstance(nlp_result, dict) else {}
		description = entities.get("description") or "(no description provided)"
		action = entities.get("action") or "task"
		task_datetime = entities.get("datetime")
		people = entities.get("people") or []
		priority = entities.get("priority") or "normal"

		if isinstance(task_datetime, datetime):
			dt_value = task_datetime.isoformat()
		else:
			dt_value = str(task_datetime) if task_datetime else None

		context["last_task"] = {
			"description": description,
			"action": action,
			"datetime": dt_value,
			"people": people,
			"priority": priority,
		}

		lines: List[str] = ["✅ Got it! I've created a task:"]
		lines.append(f"• Action: {action}")
		lines.append(f"• Description: {description}")

		if dt_value:
			lines.append(f"• When: {self.format_datetime(dt_value)}")

		if people:
			lines.append(f"• People: {', '.join(str(person) for person in people)}")

		if str(priority).lower() != "normal":
			lines.append(f"• Priority: {str(priority).capitalize()}")

		insight = self.get_contextual_insight(entities)
		if insight:
			lines.append(f"💡 {insight}")

		return "\n".join(lines)

	def get_contextual_insight(self, entities: Dict[str, Any]) -> Optional[str]:
		"""Generate small contextual hints from extracted entities.

		Current heuristics:
		- If 'mom' appears in people -> suggest weekend reminder pattern.
		- If priority is high -> acknowledge urgency.
		"""

		people = [str(person).lower() for person in (entities.get("people") or [])]
		priority = str(entities.get("priority") or "normal").lower()

		if "mom" in people:
			return "This looks personal — weekend reminders often work well for family calls."

		if priority == "high":
			return "Marked as urgent — I can help break this into smaller immediate next steps."

		return None

	def format_datetime(self, dt_string: str) -> str:
		"""Convert ISO datetime string to a human-friendly phrase.

		Format behavior:
		- Today at h:mm AM/PM
		- Tomorrow at h:mm AM/PM
		- <DayName> at h:mm AM/PM for dates within this week
		- <MonthName> <Day> at h:mm AM/PM for later dates
		"""

		if not dt_string:
			return "No date specified"

		try:
			dt = datetime.fromisoformat(dt_string)
		except ValueError:
			return dt_string

		now = datetime.now(dt.tzinfo) if dt.tzinfo else datetime.now()
		today = now.date()
		tomorrow = (now + timedelta(days=1)).date()
		target_date = dt.date()

		hour_12 = dt.hour % 12 or 12
		minute = f"{dt.minute:02d}"
		am_pm = "AM" if dt.hour < 12 else "PM"
		time_part = f"{hour_12}:{minute} {am_pm}"

		if target_date == today:
			return f"Today at {time_part}"

		if target_date == tomorrow:
			return f"Tomorrow at {time_part}"

		if 0 <= (target_date - today).days < 7:
			return f"{dt.strftime('%A')} at {time_part}"

		return f"{dt.strftime('%B')} {dt.day} at {time_part}"
