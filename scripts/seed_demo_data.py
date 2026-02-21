#!/usr/bin/env python3
"""Seed SmartTask AI database with realistic demo tasks and optional conversations."""

from __future__ import annotations

import argparse
import importlib
import random
from datetime import datetime, timedelta
from pathlib import Path
from typing import List

import sys

PROJECT_ROOT = Path(__file__).resolve().parent.parent
BACKEND_DIR = PROJECT_ROOT / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

create_app = importlib.import_module("app").create_app
db = importlib.import_module("database").db
Conversation = importlib.import_module("models").Conversation
Task = importlib.import_module("models").Task

try:
    from faker import Faker
except Exception:
    Faker = None


def _color(text: str, code: str) -> str:
    return f"\033[{code}m{text}\033[0m"


def info(message: str) -> None:
    print(_color(f"ℹ️  {message}", "94"))


def ok(message: str) -> None:
    print(_color(f"✅ {message}", "92"))


def warn(message: str) -> None:
    print(_color(f"⚠️  {message}", "93"))


def fail(message: str) -> None:
    print(_color(f"❌ {message}", "91"))


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Seed demo data for SmartTask AI")
    parser.add_argument("--clear", action="store_true", help="Delete existing tasks/conversations first")
    parser.add_argument("--count", type=int, default=24, help="Number of demo tasks to create (default: 24)")
    parser.add_argument(
        "--with-conversations",
        action="store_true",
        help="Create sample conversation records linked to tasks",
    )
    return parser.parse_args()


def build_task_templates() -> List[dict]:
    return [
        {"description": "Call mom", "action": "call", "category": "personal", "people": ["Mom"]},
        {"description": "Team meeting", "action": "meet", "category": "work", "people": ["Alice", "Bob"]},
        {"description": "Buy groceries", "action": "buy", "category": "personal", "people": []},
        {"description": "Email Sarah project update", "action": "email", "category": "work", "people": ["Sarah"]},
        {"description": "Review sprint backlog", "action": "review", "category": "work", "people": ["John"]},
        {"description": "Gym session", "action": "exercise", "category": "health", "people": []},
        {"description": "Doctor appointment", "action": "visit", "category": "health", "people": []},
        {"description": "Pay electricity bill", "action": "pay", "category": "finance", "people": []},
        {"description": "Study ML concepts", "action": "study", "category": "learning", "people": []},
        {"description": "Weekly sync with Alice", "action": "meet", "category": "work", "people": ["Alice"]},
        {"description": "Call mom about weekend plans", "action": "call", "category": "personal", "people": ["Mom"]},
        {"description": "Prepare team meeting notes", "action": "prepare", "category": "work", "people": ["Bob"]},
        {"description": "Buy groceries for the week", "action": "buy", "category": "personal", "people": []},
    ]


def random_datetime(offset_days: int) -> datetime:
    base = datetime.utcnow() + timedelta(days=offset_days)
    hour = random.choice([8, 9, 10, 11, 14, 15, 16, 18, 20])
    minute = random.choice([0, 15, 30, 45])
    return base.replace(hour=hour, minute=minute, second=0, microsecond=0)


def maybe_completed(status: str, dt: datetime) -> datetime | None:
    if status != "completed":
        return None
    return dt + timedelta(hours=random.choice([1, 2, 3, 5]))


def main() -> int:
    args = parse_args()
    count = max(20, min(args.count, 30))

    fake = Faker() if Faker else None
    if fake is None:
        warn("Faker not available; using static descriptions only.")

    app = create_app()
    created_tasks = []
    created_conversations = 0

    with app.app_context():
        try:
            if args.clear:
                info("Clearing existing tasks and conversations...")
                Conversation.query.delete()
                Task.query.delete()
                db.session.commit()
                ok("Existing data cleared")

            templates = build_task_templates()
            priorities = ["low", "normal", "high"]
            statuses = ["pending", "completed", "pending", "pending", "completed"]
            locations = [None, "Office", "Home", "Conference Room A", "Gym", "Downtown"]

            info(f"Creating {count} demo tasks...")
            for index in range(count):
                template = templates[index % len(templates)]

                description = template["description"]
                if fake and index % 6 == 0:
                    description = f"{description} - {fake.sentence(nb_words=4).rstrip('.')}"

                status = random.choice(statuses)
                priority = random.choice(priorities)
                task_dt = random_datetime(offset_days=random.randint(-5, 7))

                task = Task(
                    user_id="default_user",
                    description=description,
                    action=template.get("action"),
                    datetime=task_dt,
                    created_at=datetime.utcnow() - timedelta(days=random.randint(0, 14)),
                    updated_at=datetime.utcnow(),
                    completed_at=maybe_completed(status, task_dt),
                    priority=priority,
                    status=status,
                    category=template.get("category"),
                    people=template.get("people", []),
                    location=random.choice(locations),
                    notes=(
                        fake.sentence(nb_words=8) if fake and index % 4 == 0 else ""
                    )
                    or None,
                    confidence=round(random.uniform(0.72, 0.98), 2),
                )
                db.session.add(task)
                created_tasks.append(task)

            db.session.commit()
            ok(f"Created {len(created_tasks)} tasks")

            if args.with_conversations:
                info("Creating sample conversations...")
                for task in created_tasks[: min(12, len(created_tasks))]:
                    user_msg = Conversation(
                        user_id="default_user",
                        role="user",
                        content=task.description,
                        timestamp=task.created_at or datetime.utcnow(),
                        task_id=task.id,
                        entities={
                            "action": task.action,
                            "datetime": task.datetime.isoformat() if task.datetime else None,
                            "people": task.people,
                            "priority": task.priority,
                            "description": task.description,
                        },
                    )
                    bot_msg = Conversation(
                        user_id="default_user",
                        role="assistant",
                        content="✅ Got it! I've created a task for that.",
                        timestamp=(task.created_at or datetime.utcnow()) + timedelta(seconds=2),
                        task_id=task.id,
                        entities=None,
                    )
                    db.session.add(user_msg)
                    db.session.add(bot_msg)
                    created_conversations += 2

                db.session.commit()
                ok(f"Created {created_conversations} conversation records")

            total = Task.query.count()
            completed = Task.query.filter_by(status="completed").count()
            pending = Task.query.filter_by(status="pending").count()

            print()
            ok("Demo data seeding complete")
            print(f"- Total tasks: {total}")
            print(f"- Completed: {completed}")
            print(f"- Pending: {pending}")
            print("- Recurring patterns included: call mom, team meeting, buy groceries")
            if args.with_conversations:
                print(f"- Conversations created: {created_conversations}")

            return 0
        except Exception as exc:
            db.session.rollback()
            fail(f"Seeding failed: {exc}")
            return 1


if __name__ == "__main__":
    raise SystemExit(main())
