"""Task model for SmartTask AI.

Defines the primary task entity used by the task management and NLP pipelines.
Includes lifecycle timestamps, metadata fields, and helper methods for display
and API serialization.
"""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import CheckConstraint, func

from database.db import db


class Task(db.Model):
	"""Represents a user task extracted from conversations or created manually.

	The model stores both operational task information (status, priority,
	datetime) and AI-related metadata (confidence, people, category).
	"""

	__tablename__ = "tasks"

	__table_args__ = (
		CheckConstraint(
			"priority IN ('low', 'normal', 'high')",
			name="ck_tasks_priority_valid",
		),
		CheckConstraint(
			"status IN ('pending', 'completed', 'cancelled')",
			name="ck_tasks_status_valid",
		),
		CheckConstraint(
			"task_type IN ('call', 'meeting', 'conference', 'visit', 'dinner', 'lunch', 'email', 'work', 'personal', 'shopping', 'travel', 'health', 'other')",
			name="ck_tasks_type_valid",
		),
	)

	id = db.Column(db.Integer, primary_key=True)
	user_id = db.Column(db.String(50), default="default_user", index=True)
	description = db.Column(db.Text, nullable=False)
	action = db.Column(db.String(50), nullable=True)
	datetime = db.Column(db.DateTime, nullable=True)
	created_at = db.Column(db.DateTime, default=func.now(), nullable=False)
	updated_at = db.Column(
		db.DateTime,
		default=func.now(),
		onupdate=func.now(),
		nullable=False,
	)
	completed_at = db.Column(db.DateTime, nullable=True)
	priority = db.Column(db.String(20), default="normal", nullable=False)
	status = db.Column(db.String(20), default="pending", nullable=False)
	category = db.Column(db.String(50), nullable=True)
	task_type = db.Column(db.String(50), default="other", nullable=False)
	people = db.Column(db.JSON, nullable=True)
	location = db.Column(db.String(100), nullable=True)
	notes = db.Column(db.Text, nullable=True)
	confidence = db.Column(db.Float, default=0.0, nullable=False)
	email_reminder = db.Column(db.Boolean, default=False, nullable=False)
	email_address = db.Column(db.String(255), nullable=True)
	google_calendar_event_id = db.Column(db.String(255), nullable=True, index=True)

	def __repr__(self) -> str:
		"""Return a concise debug representation with ID and short description."""
		short_description = (
			f"{self.description[:37]}..."
			if self.description and len(self.description) > 40
			else self.description
		)
		return f"<Task id={self.id} description='{short_description}'>"

	def to_dict(self) -> dict:
		"""Serialize the task model to a JSON-friendly dictionary.

		Returns:
			dict: A dictionary suitable for API responses. Datetime fields are
			serialized using ISO 8601 strings when present.
		"""

		return {
			"id": self.id,
			"user_id": self.user_id,
			"description": self.description,
			"action": self.action,
			"datetime": self.datetime.isoformat() if self.datetime else None,
			"created_at": self.created_at.isoformat() if self.created_at else None,
			"updated_at": self.updated_at.isoformat() if self.updated_at else None,
			"completed_at": self.completed_at.isoformat() if self.completed_at else None,
			"priority": self.priority,
			"status": self.status,
			"category": self.category,
			"task_type": self.task_type,
			"people": self.people,
			"location": self.location,
			"notes": self.notes,
			"confidence": self.confidence,
			"email_reminder": self.email_reminder,
			"email_address": self.email_address,
			"google_calendar_event_id": self.google_calendar_event_id,
		}
