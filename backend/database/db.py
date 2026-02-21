"""Database initialization utilities for SmartTask AI.

This module exposes a shared SQLAlchemy instance and a helper to bind it to a
Flask application and create database tables.
"""

from __future__ import annotations

from flask import Flask
from flask_sqlalchemy import SQLAlchemy


# Shared SQLAlchemy extension instance used across application models.
db = SQLAlchemy()


def init_db(app: Flask) -> bool:
	"""Initialize and create database tables for a Flask application.

	Args:
		app: The Flask application instance to bind with SQLAlchemy.

	Returns:
		bool: True if initialization and table creation succeed, else False.

	Behavior:
		- Attaches the SQLAlchemy extension to the Flask app.
		- Enters the application context and creates all declared tables.
		- Prints a success message when complete.
		- Catches and reports errors without crashing caller code.
	"""

	try:
		db.init_app(app)

		with app.app_context():
			db.create_all()

		print("Database initialized successfully.")
		return True
	except Exception as exc:
		print(f"Database initialization failed: {exc}")
		return False
