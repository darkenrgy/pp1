"""Main Flask application entrypoint for SmartTask AI.

Exposes an app factory for production/testing usage and a runnable development
entrypoint when executed directly.
"""

from __future__ import annotations

import os
from pathlib import Path

from dotenv import load_dotenv
from flask import Flask, jsonify
from flask_cors import CORS

from config import Config
from database import db, init_db
from routes import chat_bp, insights_bp, tasks_bp

# Load environment variables from .env file
env_path = Path(__file__).resolve().parent.parent / ".env"
if env_path.exists():
	load_dotenv(env_path)


def create_app(config_class: type[Config] = Config) -> Flask:
	"""Create and configure the Flask application instance.

	Args:
		config_class: Configuration class to load into the Flask app.

	Returns:
		Configured Flask application.
	"""

	app = Flask(__name__)
	app.config.from_object(config_class)

	CORS(app, resources={r"/api/*": {"origins": "*"}})

	@app.get("/api/health")
	def health_check():
		"""Health check endpoint for uptime and readiness verification."""
		return (
			jsonify(
				{
					"status": "healthy",
					"message": "SmartTask AI is running",
					"version": "1.0.0",
				}
			),
			200,
		)

	@app.get("/")
	def root():
		"""Root API information endpoint."""
		return (
			jsonify(
				{
					"name": "SmartTask AI API",
					"version": "1.0.0",
					"status": "online",
					"available_endpoints": [
						"/api/health",
						"/api/chat",
						"/api/chat/history",
						"/api/tasks",
						"/api/tasks/<id>",
						"/api/tasks/<id>/complete",
						"/api/insights",
						"/api/insights/stats",
					],
				}
			),
			200,
		)

	with app.app_context():
		from models import Conversation, Task  # noqa: F401

		if not init_db(app):
			raise RuntimeError("Database initialization failed")

	app.register_blueprint(chat_bp, url_prefix="/api")
	app.register_blueprint(tasks_bp, url_prefix="/api")
	app.register_blueprint(insights_bp, url_prefix="/api")

	return app


if __name__ == "__main__":
	print("\n Starting SmartTask AI Backend...")
	print(" NLP + Task Intelligence Engine")
	print(" Server: http://0.0.0.0:5000")
	print("  Health: http://0.0.0.0:5000/api/health\n")

	application = create_app()
	application.run(host="0.0.0.0", port=5000, debug=True)
