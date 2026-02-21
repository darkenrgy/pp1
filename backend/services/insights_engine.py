"""AI insights engine for SmartTask AI.

This module analyzes a user's task history and returns actionable insights about
time habits, task categories, completion performance, and recurring patterns.

Example:
	>>> engine = InsightsEngine(db.session)
	>>> insights = engine.generate_insights("default_user")
	>>> insights[0]["type"]
	'time_pattern'
"""

from __future__ import annotations

from collections import Counter
from datetime import datetime
from typing import Any, Dict, List, Optional, Sequence, Set

import numpy as np
from sklearn.cluster import KMeans

from models.task import Task


class InsightsEngine:
	"""Generates machine-learning-assisted user productivity insights.

	The engine consumes task records and returns a list of structured insight
	dictionaries that can be rendered directly in frontend cards or reports.
	"""

	def __init__(self, db_session: Any) -> None:
		"""Initialize the insights engine.

		Args:
			db_session: SQLAlchemy session or compatible query interface.
		"""

		self.db_session = db_session

	def generate_insights(self, user_id: str) -> List[Dict[str, Any]]:
		"""Generate insights for all tasks associated with a user.

		Args:
			user_id: Identifier of the user whose tasks should be analyzed.

		Returns:
			List of insight dictionaries. If user has fewer than 5 tasks,
			returns a single onboarding insight message.
		"""

		try:
			tasks: List[Task] = (
				self.db_session.query(Task).filter_by(user_id=user_id).all()
			)
		except Exception as exc:
			return [
				{
					"type": "error",
					"icon": "⚠️",
					"message": f"Unable to generate insights right now: {exc}",
					"data": {},
				}
			]

		if len(tasks) < 5:
			return [
				{
					"type": "onboarding",
					"icon": "🌱",
					"message": "Add at least 5 tasks to unlock personalized insights.",
					"data": {"task_count": len(tasks), "minimum_required": 5},
				}
			]

		insights: List[Dict[str, Any]] = []

		for analyzer in (
			self._analyze_time_patterns,
			self._analyze_categories,
			self._analyze_completion_rate,
			self._find_recurring_tasks,
		):
			insight = analyzer(tasks)
			if insight is not None:
				insights.append(insight)

		research_insight = self._analyze_research_patterns(tasks)
		if research_insight is not None:
			insights.append(research_insight)

		if not insights:
			insights.append(
				{
					"type": "summary",
					"icon": "ℹ️",
					"message": "Not enough structured task data yet for detailed insights.",
					"data": {"task_count": len(tasks)},
				}
			)

		return insights

	def _analyze_time_patterns(self, tasks: Sequence[Task]) -> Optional[Dict[str, Any]]:
		"""Analyze preferred task scheduling times.

		- Extracts hours from task datetimes.
		- Uses Counter to identify most common hour.
		- Maps most common hour into a time period:
		  morning (6-12), afternoon (12-17), evening (17-21), night (21-6).
		- Optionally applies KMeans clustering on hours for richer pattern data.
		"""

		hours = [
			task.datetime.hour
			for task in tasks
			if isinstance(getattr(task, "datetime", None), datetime)
		]

		if not hours:
			return None

		hour_counts = Counter(hours)
		preferred_hour, _ = hour_counts.most_common(1)[0]
		period = self._period_from_hour(preferred_hour)

		cluster_centers: List[float] = []
		unique_hours = len(set(hours))
		if unique_hours >= 2:
			try:
				hour_array = np.array(hours, dtype=float).reshape(-1, 1)
				cluster_count = min(3, unique_hours)
				kmeans = KMeans(n_clusters=cluster_count, n_init=10, random_state=42)
				kmeans.fit(hour_array)
				cluster_centers = sorted(
					[float(center[0]) for center in kmeans.cluster_centers_]
				)
			except Exception:
				cluster_centers = []

		domain = self._detect_domain(tasks)
		if domain == "research":
			message = f"You schedule most research activities in the {period}."
		else:
			message = f"You schedule most tasks in the {period}."

		return {
			"type": "time_pattern",
			"icon": "⏰",
			"message": message,
			"data": {
				"preferred_hour": preferred_hour,
				"distribution": dict(sorted(hour_counts.items())),
				"period": period,
				"hour_clusters": cluster_centers,
			},
		}

	def _analyze_categories(self, tasks: Sequence[Task]) -> Optional[Dict[str, Any]]:
		"""Analyze categories/actions and return top pattern insight."""

		categories = [
			str(task.category).strip().lower()
			for task in tasks
			if getattr(task, "category", None)
		]

		actions = [
			str(task.action).strip().lower()
			for task in tasks
			if getattr(task, "action", None)
		]

		values = categories if categories else actions
		if not values:
			return None

		value_counts = Counter(values)
		top_three = value_counts.most_common(3)
		top_action, top_count = top_three[0]

		domain = self._detect_domain(tasks)
		if domain == "research":
			icon = "🔬"
			message = f"Your most common research activity: '{top_action}' ({top_count} times)."
		else:
			icon = "📊"
			message = f"Your most common task type: '{top_action}' ({top_count} times)."

		return {
			"type": "category_pattern",
			"icon": icon,
			"message": message,
			"data": {
				"top_action": top_action,
				"top_actions": [{"action": act, "count": cnt} for act, cnt in top_three],
			},
		}

	def _detect_domain(self, tasks: Sequence[Task]) -> str:
		"""Detect whether user's task profile is research-oriented or general."""

		research_categories = {"papers", "experiments", "writing", "deadlines", "review"}
		categories = [
			str(task.category).strip().lower()
			for task in tasks
			if getattr(task, "category", None)
		]

		if not categories:
			return "general"

		research_count = sum(1 for category in categories if category in research_categories)
		if research_count > len(categories) / 2:
			return "research"
		return "general"

	def _analyze_research_patterns(self, tasks: Sequence[Task]) -> Optional[Dict[str, Any]]:
		"""Generate research-specific insights from papers and experiments activity."""

		if self._detect_domain(tasks) != "research":
			return None

		papers = [
			task
			for task in tasks
			if (
				"paper" in str(getattr(task, "description", "")).lower()
				or str(getattr(task, "category", "")).strip().lower() == "papers"
			)
		]
		experiments = [
			task
			for task in tasks
			if str(getattr(task, "category", "")).strip().lower() == "experiments"
		]

		if len(papers) >= 3:
			return {
				"type": "reading_pattern",
				"icon": "📚",
				"message": (
					f"You've reviewed {len(papers)} papers recently. "
					"Great progress on literature review!"
				),
				"data": {"papers_count": len(papers)},
			}

		if len(experiments) >= 3:
			return {
				"type": "experiment_pattern",
				"icon": "🔬",
				"message": f"You've run {len(experiments)} experiments. Keep the momentum!",
				"data": {"experiment_count": len(experiments)},
			}

		return None

	def _analyze_completion_rate(self, tasks: Sequence[Task]) -> Dict[str, Any]:
		"""Compute completion rate statistics and motivation tier.

		Completion is counted when `status == 'completed'` or `completed_at` is set.
		Emoji tiers:
		- 🔥 for >= 80%
		- 📈 for >= 60%
		- 💪 otherwise
		"""

		total_tasks = len(tasks)
		if total_tasks == 0:
			completion_rate = 0.0
			completed_tasks = 0
		else:
			completed_tasks = sum(
				1
				for task in tasks
				if getattr(task, "status", "") == "completed"
				or getattr(task, "completed_at", None) is not None
			)
			completion_rate = (completed_tasks / total_tasks) * 100

		if completion_rate >= 80:
			emoji = "🔥"
		elif completion_rate >= 60:
			emoji = "📈"
		else:
			emoji = "💪"

		return {
			"type": "completion_rate",
			"icon": emoji,
			"message": (
				f"You complete {completion_rate:.1f}% of your tasks "
				f"({completed_tasks}/{total_tasks})."
			),
			"data": {
				"completed": completed_tasks,
				"total": total_tasks,
				"completion_rate": round(completion_rate, 2),
			},
		}

	def _find_recurring_tasks(self, tasks: Sequence[Task]) -> Optional[Dict[str, Any]]:
		"""Identify recurring tasks by description similarity.

		Similarity rule:
			Two task descriptions are considered similar if they share at least
			two normalized words.

		Pattern threshold:
			Returns an insight when a recurring pattern appears 3+ times.
		"""

		descriptions = [
			str(task.description).strip()
			for task in tasks
			if getattr(task, "description", None)
		]

		if len(descriptions) < 3:
			return None

		word_sets = [self._normalize_words(description) for description in descriptions]

		clusters: List[Dict[str, Any]] = []
		for index, words in enumerate(word_sets):
			if not words:
				continue

			placed = False
			for cluster in clusters:
				representative = cluster["representative_words"]
				if len(words.intersection(representative)) >= 2:
					cluster["indexes"].append(index)
					cluster["representative_words"] = representative.union(words)
					placed = True
					break

			if not placed:
				clusters.append(
					{
						"indexes": [index],
						"representative_words": set(words),
					}
				)

		recurring_clusters = [cluster for cluster in clusters if len(cluster["indexes"]) >= 3]
		if not recurring_clusters:
			return None

		best_cluster = max(recurring_clusters, key=lambda cluster: len(cluster["indexes"]))
		count = len(best_cluster["indexes"])
		sample_description = descriptions[best_cluster["indexes"][0]]

		return {
			"type": "recurring_pattern",
			"icon": "🔁",
			"message": (
				"You seem to repeat a similar task frequently: "
				f"'{sample_description[:80]}{'...' if len(sample_description) > 80 else ''}' "
				f"({count} times)."
			),
			"data": {
				"count": count,
				"sample_description": sample_description,
				"cluster_size": count,
			},
		}

	@staticmethod
	def _period_from_hour(hour: int) -> str:
		"""Map a 24-hour integer to a named time period."""

		if 6 <= hour < 12:
			return "morning"
		if 12 <= hour < 17:
			return "afternoon"
		if 17 <= hour < 21:
			return "evening"
		return "night"

	@staticmethod
	def _normalize_words(text: str) -> Set[str]:
		"""Normalize text into a set of lowercase alphanumeric words."""

		cleaned = [
			"".join(character for character in token.lower() if character.isalnum())
			for token in text.split()
		]
		return {word for word in cleaned if len(word) >= 3}
