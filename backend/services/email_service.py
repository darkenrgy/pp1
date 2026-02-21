"""Email reminder service for SmartTask AI.

Handles sending email reminders for tasks with email_reminder enabled.
Supports both immediate notifications and scheduled reminders close to task datetime.
"""

from __future__ import annotations

import os
import smtplib
from datetime import datetime, timedelta
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from typing import Optional

from models import Task


class EmailService:
	"""Service for sending task reminder emails."""

	def __init__(self) -> None:
		"""Initialize email service with SMTP configuration from environment."""
		self.smtp_host = os.getenv("SMTP_HOST", "smtp.gmail.com")
		self.smtp_port = int(os.getenv("SMTP_PORT", "587"))
		self.sender_email = os.getenv("SENDER_EMAIL", "smarttask@example.com")
		self.sender_password = os.getenv("SENDER_PASSWORD", "")
		self.enabled = bool(self.sender_password and self.sender_email)

	def send_task_reminder(
		self,
		task: Task,
		recipient_email: str,
		reminder_type: str = "task_created",
	) -> bool:
		"""Send an email reminder for a task.

		Args:
			task: The Task object to remind about.
			recipient_email: Email address to send reminder to.
			reminder_type: Type of reminder (e.g., 'task_created', 'due_soon', 'overdue').

		Returns:
			bool: True if email sent successfully, False otherwise.
		"""
		if not self.enabled:
			return False

		try:
			subject = self._get_subject(task, reminder_type)
			body = self._get_body(task, reminder_type)

			message = MIMEMultipart("alternative")
			message["Subject"] = subject
			message["From"] = self.sender_email
			message["To"] = recipient_email

			# Plain text alternative
			part_text = MIMEText(self._get_plain_text_body(task, reminder_type), "plain")
			message.attach(part_text)

			# HTML version
			part_html = MIMEText(body, "html")
			message.attach(part_html)

			with smtplib.SMTP(self.smtp_host, self.smtp_port) as server:
				server.starttls()
				server.login(self.sender_email, self.sender_password)
				server.sendmail(
					self.sender_email,
					recipient_email,
					message.as_string(),
				)

			return True

		except Exception as exc:
			print(f"Failed to send email reminder: {exc}")
			return False

	def send_bulk_reminders(self) -> int:
		"""Send reminders for all tasks with email_reminder enabled and approaching deadlines.

		Returns:
			int: Number of reminders sent successfully.
		"""
		if not self.enabled:
			return 0

		now = datetime.now()
		sent_count = 0

		# Get tasks due in the next 24 hours
		tasks_due_soon = Task.query.filter(
			Task.email_reminder == True,
			Task.datetime.isnot(None),
			Task.status == "pending",
			Task.datetime <= now + timedelta(hours=24),
			Task.datetime > now,
		).all()

		for task in tasks_due_soon:
			if task.email_address and self.send_task_reminder(
				task, task.email_address, "due_soon"
			):
				sent_count += 1

		return sent_count

	def _get_subject(self, task: Task, reminder_type: str) -> str:
		"""Get email subject line based on reminder type."""
		if reminder_type == "task_created":
			return f"Task Created: {task.description[:50]}"
		elif reminder_type == "due_soon":
			hours_until = self._hours_until_task(task)
			if hours_until <= 1:
				return f"⏰ Task Due Very Soon: {task.description[:40]}"
			return f"📅 Task Due in {int(hours_until)} hours: {task.description[:40]}"
		elif reminder_type == "overdue":
			return f"⚠️ Task Overdue: {task.description[:50]}"
		return f"Task Reminder: {task.description[:50]}"

	def _get_body(self, task: Task, reminder_type: str) -> str:
		"""Get HTML email body."""
		task_type_badge = self._get_task_type_badge(task.task_type)
		priority_badge = self._get_priority_badge(task.priority)

		datetime_str = (
			task.datetime.strftime("%B %d, %Y at %I:%M %p")
			if task.datetime
			else "No specific date set"
		)

		body = f"""
		<html>
		<head>
			<style>
				body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif; }}
				.container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
				.task-card {{ border: 1px solid #e0e0e0; border-radius: 8px; padding: 20px; background: #f9f9f9; }}
				.task-title {{ font-size: 18px; font-weight: bold; color: #333; margin: 10px 0; }}
				.task-details {{ color: #666; margin: 10px 0; }}
				.badge {{ display: inline-block; padding: 4px 8px; border-radius: 4px; margin-right: 5px; font-size: 12px; font-weight: bold; }}
				.badge-type {{ background: #e3f2fd; color: #1976d2; }}
				.badge-priority-high {{ background: #ffebee; color: #c62828; }}
				.badge-priority-normal {{ background: #f3e5f5; color: #7b1fa2; }}
				.badge-priority-low {{ background: #e8f5e9; color: #388e3c; }}
				.button {{ display: inline-block; padding: 10px 20px; background: #1976d2; color: white; text-decoration: none; border-radius: 4px; margin-top: 15px; }}
				.footer {{ color: #999; font-size: 12px; margin-top: 20px; padding-top: 20px; border-top: 1px solid #ddd; }}
			</style>
		</head>
		<body>
			<div class="container">
				<div class="task-card">
					<div class="task-title">{task.description}</div>
					<div class="task-details">
						<strong>Type:</strong> <span class="badge badge-type">{task_type_badge}</span><br>
						<strong>Priority:</strong> <span class="badge badge-priority-{task.priority}">{task.priority.capitalize()}</span><br>
						<strong>Due:</strong> {datetime_str}<br>
						{f'<strong>Location:</strong> {task.location}<br>' if task.location else ''}
						{f'<strong>People:</strong> {", ".join(task.people)}<br>' if task.people else ''}
					</div>
				</div>
				<a href="http://localhost:5173" class="button">View Task in SmartTask</a>
				<div class="footer">
					<p>SmartTask AI - Your personal task management assistant</p>
					<p>You received this email because you have email reminders enabled for this task.</p>
				</div>
			</div>
		</body>
		</html>
		"""
		return body

	def _get_plain_text_body(self, task: Task, reminder_type: str) -> str:
		"""Get plain text email body."""
		datetime_str = (
			task.datetime.strftime("%B %d, %Y at %I:%M %p")
			if task.datetime
			else "No specific date set"
		)

		body = f"""Task Reminder: {task.description}

Type: {task.task_type}
Priority: {task.priority}
Due: {datetime_str}
"""
		if task.location:
			body += f"Location: {task.location}\n"
		if task.people:
			body += f"People: {', '.join(task.people)}\n"

		body += "\nView this task in SmartTask: http://localhost:5173\n"

		return body

	def _get_task_type_badge(self, task_type: str) -> str:
		"""Get display name for task type."""
		type_names = {
			"call": "📞 Call",
			"meeting": "📋 Meeting",
			"conference": "🎤 Conference",
			"visit": "🚗 Visit",
			"dinner": "🍽️ Dinner",
			"lunch": "🍽️ Lunch",
			"email": "📧 Email",
			"work": "💼 Work",
			"personal": "👤 Personal",
			"shopping": "🛒 Shopping",
			"travel": "✈️ Travel",
			"health": "🏥 Health",
			"other": "📌 Other",
		}
		return type_names.get(task_type, task_type.capitalize())

	def _get_priority_badge(self, priority: str) -> str:
		"""Get display name for priority."""
		return priority.capitalize()

	def _hours_until_task(self, task: Task) -> float:
		"""Calculate hours until task datetime."""
		if not task.datetime:
			return float("inf")
		now = datetime.now()
		delta = task.datetime - now
		return delta.total_seconds() / 3600
