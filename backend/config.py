"""Application configuration for SmartTask AI.

This module centralizes Flask settings so the app can switch behavior based on
execution environment (development, production, or test) without changing code.
"""

from __future__ import annotations

import os
from pathlib import Path


# Absolute path to the backend folder (directory containing this file).
BASE_DIR = Path(__file__).resolve().parent

# Project-level data folder lives one level above backend: ../data
DATA_DIR = BASE_DIR.parent / "data"

# SQLite database file used by development/production by default.
DB_PATH = DATA_DIR / "smarttask.db"


class Config:
	"""Base configuration shared across all environments.

	Notes:
	- Keep defaults safe and deterministic.
	- Allow environment variables to override sensitive/runtime values.
	- Store model identifiers here so services can read from one source.
	"""

	# Secret key used for session signing and security-sensitive operations.
	# Falls back to a local dev key if no environment variable is provided.
	SECRET_KEY = os.getenv("SECRET_KEY", "smarttask-dev-secret-key")

	# Use DATABASE_URL when provided, else fallback to local SQLite file.
	SQLALCHEMY_DATABASE_URI = os.getenv("DATABASE_URL", f"sqlite:///{DB_PATH.as_posix()}")

	# Disable SQLAlchemy event system overhead unless explicitly needed.
	SQLALCHEMY_TRACK_MODIFICATIONS = False

	# NLP model configuration (SpaCy pipeline name).
	SPACY_MODEL = os.getenv("SPACY_MODEL", "en_core_web_sm")

	# Hugging Face model for intent / zero-shot classification.
	TRANSFORMERS_MODEL = os.getenv("TRANSFORMERS_MODEL", "facebook/bart-large-mnli")

	# Maximum number of messages retained in conversation context.
	MAX_CONVERSATION_HISTORY = int(os.getenv("MAX_CONVERSATION_HISTORY", "50"))

	# Minimum tasks required before generating meaningful insights.
	INSIGHTS_MIN_TASKS = int(os.getenv("INSIGHTS_MIN_TASKS", "5"))


class DevelopmentConfig(Config):
	"""Configuration for local development."""

	DEBUG = True


class ProductionConfig(Config):
	"""Configuration for production deployments."""

	DEBUG = False


class TestConfig(Config):
	"""Configuration for automated/unit testing.

	Uses an in-memory SQLite database so tests are isolated, fast, and do not
	mutate local development data.
	"""

	TESTING = True
	DEBUG = False
	SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"


# Helpful mapping for app factory usage, e.g.:
# app.config.from_object(config_by_name[env_name])
config_by_name = {
	"development": DevelopmentConfig,
	"production": ProductionConfig,
	"test": TestConfig,
	"default": DevelopmentConfig,
}
