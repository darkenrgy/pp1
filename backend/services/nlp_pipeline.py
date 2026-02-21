"""NLP pipeline for SmartTask AI.

This module provides a high-level NLP service that combines:
- SpaCy linguistic parsing + named entity recognition
- Hugging Face zero-shot intent classification
- Natural language datetime parsing

Example:
	>>> pipeline = NLPPipeline()
	>>> result = pipeline.process("Remind me to call mom tomorrow at 3pm")
	>>> result["intent"]
	{'label': 'create_task', 'score': 0.92}
	>>> result["entities"]
	{
		'action': 'call',
		'datetime': datetime(...),
		'people': ['mom'],
		'location': None,
		'priority': 'normal',
		'description': 'Remind me to call mom tomorrow at 3pm'
	}
"""

from __future__ import annotations

import os
from datetime import datetime
from typing import Any, Dict, List, Optional

import dateparser
import spacy
import transformers


class NLPPipeline:
	"""End-to-end NLP pipeline for intent and entity extraction.

	Responsibilities:
	- Classify user intent from free-form text.
	- Extract entities relevant to task management workflows.
	- Compute a simple overall confidence score for downstream logic.
	"""

	def __init__(self) -> None:
		"""Initialize NLP models and intent labels.

		Model loading is deferred (lazy) until first use to allow the application
		to start quickly without waiting for large ML assets.
		"""

		self.intent_labels: List[str] = [
			"create_task",
			"query_tasks",
			"update_task",
			"delete_task",
			"view_schedule",
			"get_insights",
			"general_conversation",
		]

		self.nlp = None
		self.classifier = None
		self._nlp_loaded = False
		self._classifier_loaded = False
		self.spacy_model = os.getenv("SPACY_MODEL", "en_core_web_sm")
		self.transformers_model = os.getenv(
			"TRANSFORMERS_MODEL", "facebook/bart-large-mnli"
		)

	def _load_nlp_model(self) -> None:
		"""Lazy load SpaCy model on first use."""
		if self._nlp_loaded:
			return

		try:
			self.nlp = spacy.load(self.spacy_model)
		except Exception as exc:
			print(f"Failed to load SpaCy model '{self.spacy_model}': {exc}")
			try:
				self.nlp = spacy.blank("en")
			except Exception as blank_exc:
				print(f"Failed to initialize fallback SpaCy pipeline: {blank_exc}")
				self.nlp = None

		self._nlp_loaded = True

	def _load_classifier(self) -> None:
		"""Lazy load transformers classifier on first use."""
		if self._classifier_loaded:
			return

		try:
			self.classifier = transformers.pipeline(
				"zero-shot-classification",
				model=self.transformers_model,
			)
		except Exception as exc:
			print(
				"Failed to initialize transformers classifier "
				f"'{self.transformers_model}': {exc}"
			)
			self.classifier = None

		self._classifier_loaded = True

	def process(self, text: str) -> Dict[str, Any]:
		"""Process a user message and return intent/entities/confidence.

		Args:
			text: Raw user message.

		Returns:
			A dictionary with:
			- intent: {'label': str, 'score': float}
			- entities: action, datetime, people, location, priority, description
			- original_text: input text
			- confidence: overall confidence score in range [0.0, 1.0]
		"""

		clean_text = (text or "").strip()

		if not clean_text:
			empty_intent = {"label": "general_conversation", "score": 0.0}
			entities = {
				"action": None,
				"datetime": None,
				"people": [],
				"location": None,
				"priority": "normal",
				"description": "",
			}
			return {
				"intent": empty_intent,
				"entities": entities,
				"original_text": text,
				"confidence": 0.0,
			}

		# Lazy load models on first use
		self._load_nlp_model()
		self._load_classifier()

		doc = self.nlp(clean_text) if self.nlp is not None else None
		intent = self._classify_intent(clean_text)
		entities = self._extract_entities(doc, clean_text)
		if self._should_force_task(clean_text, intent, entities):
			intent = {
				"label": "create_task",
				"score": max(float(intent.get("score", 0.0)), 0.85),
			}
		confidence = self._calculate_confidence(doc, intent, entities)

		return {
			"intent": intent,
			"entities": entities,
			"original_text": clean_text,
			"confidence": confidence,
		}

	def _should_force_task(
		self,
		text: str,
		intent: Dict[str, Any],
		entities: Dict[str, Any],
	) -> bool:
		"""Heuristic override for task creation when intent model is uncertain."""
		label = str(intent.get("label", "general_conversation"))
		score = float(intent.get("score", 0.0))
		lowered = text.lower()

		keyword_hits = any(
			keyword in lowered
			for keyword in (
				"remind",
				"add",
				"create",
				"schedule",
				"book",
				"call",
				"email",
				"meeting",
				"appointment",
				"task",
				"todo",
				"to-do",
				"due",
				"submit",
			)
		)
		datetime_found = entities.get("datetime") is not None

		# Only override when the classifier is unsure or in general conversation.
		if label != "general_conversation" and score >= 0.6:
			return False

		return keyword_hits or datetime_found

	def _classify_intent(self, text: str) -> Dict[str, Any]:
		"""Classify user intent using zero-shot classification.

		Args:
			text: User message.

		Returns:
			Dictionary with top `label` and classifier `score`.
		"""

		if self.classifier is None:
			return {"label": "general_conversation", "score": 0.5}

		try:
			result = self.classifier(text, candidate_labels=self.intent_labels)
			labels = result.get("labels", [])
			scores = result.get("scores", [])

			if not labels or not scores:
				return {"label": "general_conversation", "score": 0.5}

			return {
				"label": str(labels[0]),
				"score": float(scores[0]),
			}
		except Exception as exc:
			print(f"Intent classification failed: {exc}")
			return {"label": "general_conversation", "score": 0.5}

	def _extract_entities(self, doc: Any, text: str) -> Dict[str, Any]:
		"""Extract task-related entities from text and SpaCy doc.

		Extraction rules:
		- `people`: PERSON entities from NER.
		- `location`: first GPE/LOC entity if present.
		- `action`: first verb token lemma.
		- `datetime`: parsed with dateparser favoring future dates.
		- `priority`: inferred from keyword heuristics.
		- `description`: original text.
		"""

		people: List[str] = []
		location: Optional[str] = None
		action: Optional[str] = None

		if doc is not None:
			try:
				people = list(
					dict.fromkeys(
						ent.text.strip() for ent in doc.ents if ent.label_ == "PERSON"
					)
				)
				locations = [
					ent.text.strip()
					for ent in doc.ents
					if ent.label_ in {"GPE", "LOC"}
				]
				location = locations[0] if locations else None

				for token in doc:
					if token.pos_ == "VERB":
						action = token.lemma_.lower().strip() or token.text.lower().strip()
						break
			except Exception as exc:
				print(f"SpaCy entity extraction failed: {exc}")

		parsed_datetime: Optional[datetime] = None
		try:
			parsed_datetime = self._parse_datetime(text)
		except Exception as exc:
			print(f"Datetime parsing failed: {exc}")

		priority = self._detect_priority(text)
		task_type = self._detect_task_type(text, action)

		return {
			"action": action,
			"datetime": parsed_datetime,
			"people": people,
			"location": location,
			"priority": priority,
			"task_type": task_type,
			"description": text,
		}

	def _parse_datetime(self, text: str) -> Optional[datetime]:
		"""Parse datetime from text with relative date support.

		Handles:
		- Relative dates: tomorrow, today, tonight
		- Day-relative: next Tuesday, this Friday
		- Absolute: March 5, 2026-03-05, March 5 at 9am
		- Times: at 2pm, at 9am, at 7
		"""
		import re
		from datetime import timedelta

		lowered_text = text.lower()
		now = datetime.now()

		# Relative date keywords
		if "tomorrow" in lowered_text:
			base_date = now + timedelta(days=1)
		elif "tonight" in lowered_text or "this evening" in lowered_text:
			base_date = now.replace(hour=19, minute=0, second=0, microsecond=0)
			if base_date <= now:
				base_date = now + timedelta(days=1)
			return base_date
		elif "today" in lowered_text:
			base_date = now
		else:
			# Try day-of-week with "next", "this", or standalone
			day_names = {
				"monday": 0, "tuesday": 1, "wednesday": 2, "thursday": 3,
				"friday": 4, "saturday": 5, "sunday": 6
			}
			target_day = None
			for day_name, day_num in day_names.items():
				if f"next {day_name}" in lowered_text or f"this {day_name}" in lowered_text:
					target_day = day_num
					break
				# Also match standalone day names (e.g., "by Friday", "on Tuesday")
				elif f" {day_name}" in lowered_text or lowered_text.startswith(f"{day_name} "):
					target_day = day_num
					break

			if target_day is not None:
				current_day = now.weekday()
				days_ahead = target_day - current_day
				if "next" in lowered_text:
					if days_ahead <= 0:
						days_ahead += 7
				elif "this" in lowered_text:
					if days_ahead < 0:
						days_ahead += 7
				else:
					# Standalone day: interpret as next occurrence (if today, use next week)
					if days_ahead <= 0:
						days_ahead += 7
				base_date = now + timedelta(days=days_ahead)
				base_date = base_date.replace(hour=0, minute=0, second=0, microsecond=0)
			else:
				# Try absolute dates (e.g., "March 5", "3/5", "March 5 2026")
				parsed = dateparser.parse(
					text,
					settings={"PREFER_DATES_FROM": "future", "RETURN_AS_TIMEZONE_AWARE": False},
				)
				if parsed and parsed > now:
					return parsed
				base_date = None

		if base_date is None:
			return None

		# Extract time from text (e.g., "at 2pm", "at 9am", "at 7")
		time_match = re.search(
			r"at\s+(\d{1,2})\s*(?::(\d{2}))?\s*(am|pm)?|(\d{1,2})\s*(am|pm)",
			lowered_text
		)
		if time_match:
			hour_str = time_match.group(1) or time_match.group(4)
			minute_str = time_match.group(2) or "0"
			ampm = time_match.group(3) or time_match.group(5)

			hour = int(hour_str)
			minute = int(minute_str) if minute_str else 0

			# Convert to 24-hour format if AM/PM is specified
			if ampm:
				if ampm == "pm" and hour != 12:
					hour += 12
				elif ampm == "am" and hour == 12:
					hour = 0

			base_date = base_date.replace(hour=hour, minute=minute, second=0, microsecond=0)

		return base_date

	def _detect_priority(self, text: str) -> str:
		"""Infer priority from heuristic keyword matching.

		High keywords:
			urgent, asap, immediately, critical, important
		Low keywords:
			whenever, sometime, maybe, eventually

		Returns:
			One of: `high`, `normal`, `low`.
		"""

		lowered = text.lower()

		high_keywords = {"urgent", "asap", "immediately", "critical", "important"}
		low_keywords = {"whenever", "sometime", "maybe", "eventually"}

		if any(keyword in lowered for keyword in high_keywords):
			return "high"

		if any(keyword in lowered for keyword in low_keywords):
			return "low"

		return "normal"

	def _detect_task_type(self, text: str, action: Optional[str] = None) -> str:
		"""Infer task type from keywords and action verbs.

		Task types:
			call, meeting, conference, visit, dinner, lunch, email, 
			work, personal, shopping, travel, health, other
		"""

		lowered = text.lower()

		# Define keyword mappings for each task type
		type_keywords = {
			"call": {"call", "phone", "dial", "ring"},
			"meeting": {"meeting", "meet", "conference call", "standup"},
			"conference": {"conference", "summit", "expo", "congress"},
			"visit": {"visit", "appointment", "checkup", "see"},
			"dinner": {"dinner", "dine", "supper", "dinner date"},
			"lunch": {"lunch", "brunch", "lunch break"},
			"email": {"email", "mail", "send email", "compose"},
			"shopping": {"shop", "buy", "purchase", "shopping", "store"},
			"travel": {"travel", "fly", "trip", "journey", "commute"},
			"health": {"doctor", "hospital", "fitness", "workout", "exercise", "health"},
		}

		# Check for keywords
		for task_type, keywords in type_keywords.items():
			if any(keyword in lowered for keyword in keywords):
				return task_type

		# Check for action verb mapping
		if action:
			verb_to_type = {
				"call": "call",
				"email": "email",
				"visit": "visit",
				"schedule": "meeting",
				"book": "meeting",
				"dine": "dinner",
				"eat": "lunch",
				"shop": "shopping",
				"travel": "travel",
				"exercise": "health",
			}
			for verb, type_name in verb_to_type.items():
				if action.lower().startswith(verb):
					return type_name

		return "other"

	def _calculate_confidence(
		self,
		doc: Any,
		intent: Dict[str, Any],
		entities: Dict[str, Any],
	) -> float:
		"""Compute an overall confidence score for extracted understanding.

		Scoring rules:
		- Start at 0.5
		- +0.2 if intent score > 0.8
		- +0.1 if datetime extracted
		- +0.1 if action extracted
		- +0.1 if people extracted
		- Cap at 1.0
		"""

		_ = doc
		score = 0.5

		intent_score = float(intent.get("score", 0.0))
		if intent_score > 0.8:
			score += 0.2

		if entities.get("datetime") is not None:
			score += 0.1

		if entities.get("action"):
			score += 0.1

		people = entities.get("people") or []
		if isinstance(people, list) and len(people) > 0:
			score += 0.1

		return min(score, 1.0)
	def detect_voice_intent(self, text: str) -> str:
		"""Detect voice command intent from text.
		
		Returns specific intent for voice commands:
		- delete_task: "remove", "delete", "cancel" task
		- update_task: "change", "modify", "update" task details
		- view_schedule: "show", "list", "view" schedule/tasks
		- create_task: (default) create new task
		"""
		lowered = text.lower()
		
		delete_keywords = {"delete", "remove", "cancel", "drop", "clear", "erase", "discard"}
		update_keywords = {
			"update",
			"change",
			"modify",
			"reschedule",
			"edit",
			"move",
			"shift",
			"postpone",
		}
		view_keywords = {"show", "list", "view", "display", "what", "what's", "whats", "tell", "schedule", "my tasks"}
		
		if any(kw in lowered for kw in delete_keywords):
			return "delete_task"
		
		if any(kw in lowered for kw in update_keywords):
			return "update_task"
		
		if any(kw in lowered for kw in view_keywords):
			# Distinguish between viewing schedule vs querying tasks
			if any(word in lowered for word in ["schedule", "upcoming", "calendar"]):
				return "view_schedule"
			return "query_tasks"
		
		return "create_task"

	def extract_task_reference(self, text: str) -> Dict[str, Any]:
		"""Extract which task user is referring to (by description, type, or status).
		
		Returns dict with:
		- description_hint: keywords user mentioned about the task
		- task_type: if mentioned (call, meeting, etc.)
		- task_id: if user said "task 1" or "first task"
		- descriptor: "last", "first", "recent", etc.
		"""
		lowered = text.lower()
		
		# Extract numeric task reference
		import re
		task_id_match = re.search(r'task\s+(\d+)', lowered)
		task_id = int(task_id_match.group(1)) if task_id_match else None
		
		# Extract descriptors
		descriptor = None
		if "last" in lowered:
			descriptor = "last"
		elif "latest" in lowered:
			descriptor = "last"
		elif "first" in lowered:
			descriptor = "first"
		elif "recent" in lowered:
			descriptor = "recent"
		
		# Extract task type reference
		task_type_keywords = {
			"call": "call",
			"meeting": "meeting",
			"conference": "conference",
			"visit": "visit",
			"dinner": "dinner",
			"lunch": "lunch",
			"email": "email",
			"work": "work",
			"personal": "personal",
			"shopping": "shopping",
			"travel": "travel",
			"health": "health",
			"paper": "work",
			"papers": "work",
			"experiment": "work",
			"experiments": "work",
		}
		task_type = None
		for kw, ttype in task_type_keywords.items():
			if kw in lowered:
				task_type = ttype
				break
		
		# Extract description hints (key words about the task)
		# Remove common words and extract meaningful ones
		stop_words = {
			"the",
			"a",
			"an",
			"to",
			"of",
			"my",
			"task",
			"delete",
			"remove",
			"update",
			"change",
			"please",
			"can",
			"you",
			"could",
			"would",
			"for",
			"with",
		}
		description_words = [
			w for w in lowered.split() 
			if len(w) > 2 and w not in stop_words and not w.startswith("task")
		]
		
		return {
			"task_id": task_id,
			"descriptor": descriptor,
			"task_type": task_type,
			"description_hint": " ".join(description_words),
		}