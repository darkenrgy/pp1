"""API route blueprints for SmartTask AI"""

from .chat import bp as chat_bp
from .insights import bp as insights_bp
from .tasks import bp as tasks_bp

__all__ = ["chat_bp", "tasks_bp", "insights_bp"]
