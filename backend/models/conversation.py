"""Conversation model for SmartTask AI chat history.

Stores user and assistant messages, supports entity extraction persistence,
and links messages to related tasks when applicable.
"""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import CheckConstraint, func

from database.db import db


class Conversation(db.Model):
	"""Represents a single chat message in a conversation stream.

	Each record tracks message author role, content, creation time, optional
	task linkage, and extracted NLP entities for downstream processing.
	"""

	__tablename__ = "conversations"

	__table_args__ = (
		CheckConstraint(
			"role IN ('user', 'assistant')",
			name="ck_conversations_role_valid",
		),
	)

	id = db.Column(db.Integer, primary_key=True)
	user_id = db.Column(db.String(50), default="default_user", index=True)
	role = db.Column(db.String(20), nullable=False)
	content = db.Column(db.Text, nullable=False)
	timestamp = db.Column(
		db.DateTime,
		default=func.now(),
		nullable=False,
		index=True,
	)
	task_id = db.Column(db.Integer, db.ForeignKey("tasks.id"), nullable=True)
	entities = db.Column(db.JSON, nullable=True)

	task = db.relationship("Task", backref="conversations", lazy=True)

	def __repr__(self) -> str:
		"""Return concise debug representation with ID and role."""
		return f"<Conversation id={self.id} role={self.role}>"

	def to_dict(self) -> dict:
		"""Serialize the conversation record to a JSON-friendly dictionary."""
		return {
			"id": self.id,
			"user_id": self.user_id,
			"role": self.role,
			"content": self.content,
			"timestamp": self.timestamp.isoformat() if self.timestamp else None,
			"task_id": self.task_id,
			"entities": self.entities,
		}
