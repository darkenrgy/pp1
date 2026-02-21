"""Insights API routes for SmartTask AI."""

from __future__ import annotations

from datetime import datetime, timedelta
from typing import Any

from flask import Blueprint, jsonify

from database import db
from models import Task
from services.insights_engine import InsightsEngine


bp = Blueprint("insights", __name__)


@bp.route("/insights", methods=["GET"])
def get_insights() -> Any:
	"""Generate and return AI insights for the default user."""
	try:
		engine = InsightsEngine(db.session)
		insights = engine.generate_insights("default_user")
		return jsonify(insights), 200
	except Exception as exc:
		return jsonify({"error": f"Internal server error: {exc}"}), 500


@bp.route("/insights/stats", methods=["GET"])
def get_insight_stats() -> Any:
	"""Return high-level task statistics for the default user."""
	try:
		user_id = "default_user"
		now = datetime.now()
		today = now.date()
		week_start = today - timedelta(days=today.weekday())
		week_end = week_start + timedelta(days=6)

		total_tasks = Task.query.filter_by(user_id=user_id).count()
		completed_tasks = Task.query.filter_by(user_id=user_id, status="completed").count()
		pending_tasks = Task.query.filter_by(user_id=user_id, status="pending").count()

		completion_rate = 0.0
		if total_tasks > 0:
			completion_rate = round((completed_tasks / total_tasks) * 100, 2)

		tasks_today = (
			Task.query.filter_by(user_id=user_id)
			.filter(db.func.date(Task.created_at) == today.isoformat())
			.count()
		)

		tasks_this_week = (
			Task.query.filter_by(user_id=user_id)
			.filter(
				db.func.date(Task.created_at) >= week_start.isoformat(),
				db.func.date(Task.created_at) <= week_end.isoformat(),
			)
			.count()
		)

		return (
			jsonify(
				{
					"total_tasks": total_tasks,
					"completed_tasks": completed_tasks,
					"pending_tasks": pending_tasks,
					"completion_rate": completion_rate,
					"tasks_this_week": tasks_this_week,
					"tasks_today": tasks_today,
				}
			),
			200,
		)
	except Exception as exc:
		return jsonify({"error": f"Internal server error: {exc}"}), 500
