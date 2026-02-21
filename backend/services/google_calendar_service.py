"""Google Calendar integration service for SmartTask AI.

This module handles syncing tasks to Google Calendar for a specific email address.
"""

from __future__ import annotations

import os
import json
from datetime import datetime, timedelta
from typing import Optional, Any, Dict
import logging

from googleapiclient.discovery import build
from google.auth.transport.requests import Request
from google.oauth2.service_account import Credentials

logger = logging.getLogger(__name__)

# Google Calendar email (the one we're syncing tasks to)
CALENDAR_EMAIL = "rohitsinghsr2003@gmail.com"
SERVICE_ACCOUNT_FILE = os.getenv("GOOGLE_SERVICE_ACCOUNT_FILE", "service-account.json")
SCOPES = ["https://www.googleapis.com/auth/calendar"]


def _get_credentials() -> Optional[Any]:
    """Load Google service account credentials from file.
    
    Returns:
        Credentials object or None if service account file not found.
    """
    try:
        if not os.path.exists(SERVICE_ACCOUNT_FILE):
            logger.warning(
                f"Service account file not found at {SERVICE_ACCOUNT_FILE}. "
                "Google Calendar sync disabled. "
                "See docs/GOOGLE_CALENDAR_SETUP.md for setup instructions."
            )
            return None

        credentials = Credentials.from_service_account_file(
            SERVICE_ACCOUNT_FILE, 
            scopes=SCOPES
        )
        return credentials
    except Exception as e:
        logger.error(f"Failed to load Google service account credentials: {e}")
        return None


def _get_calendar_service() -> Optional[Any]:
    """Create and return Google Calendar service instance.
    
    Returns:
        Google Calendar service or None if credentials unavailable.
    """
    credentials = _get_credentials()
    if not credentials:
        return None
    
    try:
        service = build("calendar", "v3", credentials=credentials)
        return service
    except Exception as e:
        logger.error(f"Failed to build Google Calendar service: {e}")
        return None


def add_task_to_calendar(
    task_title: str,
    task_description: Optional[str] = None,
    task_datetime: Optional[datetime] = None,
    task_id: Optional[int] = None,
) -> Dict[str, Any]:
    """Add a task to Google Calendar.
    
    Args:
        task_title: Name/title of the task
        task_description: Optional task description
        task_datetime: Optional datetime when task is due
        task_id: Optional task ID for linking
    
    Returns:
        Dict with 'success' (bool), 'event_id' (str or None), and 'message' (str).
    """
    service = _get_calendar_service()
    if not service:
        return {
            "success": False,
            "event_id": None,
            "message": "Google Calendar service not configured. "
                      "See docs/GOOGLE_CALENDAR_SETUP.md for setup.",
        }
    
    try:
        # Build event object
        event_data = {
            "summary": task_title,
            "description": task_description or f"Task ID: {task_id}",
        }
        
        # Add datetime if provided
        if task_datetime:
            # Use the provided datetime as start time
            start_time = task_datetime
            # Set end time to 1 hour later
            end_time = start_time + timedelta(hours=1)
            
            event_data["start"] = {
                "dateTime": start_time.isoformat(),
                "timeZone": "UTC",
            }
            event_data["end"] = {
                "dateTime": end_time.isoformat(),
                "timeZone": "UTC",
            }
        else:
            # All-day event if no time specified
            event_data["start"] = {
                "date": datetime.now().date().isoformat(),
            }
            event_data["end"] = {
                "date": (datetime.now().date() + timedelta(days=1)).isoformat(),
            }
        
        # Add notification
        event_data["reminders"] = {
            "useDefault": False,
            "overrides": [
                {"method": "notification", "minutes": 15},
            ],
        }
        
        # Create event in default calendar
        event = service.events().insert(
            calendarId="primary",
            body=event_data,
        ).execute()
        
        event_id = event.get("id")
        logger.info(f"Successfully created calendar event: {event_id} for task '{task_title}'")
        
        return {
            "success": True,
            "event_id": event_id,
            "message": f"Task added to Google Calendar ({CALENDAR_EMAIL})",
        }
    
    except Exception as e:
        error_msg = str(e)
        logger.error(f"Failed to add task to calendar: {error_msg}")
        return {
            "success": False,
            "event_id": None,
            "message": f"Failed to sync with Google Calendar: {error_msg}",
        }


def update_calendar_event(
    event_id: str,
    task_title: Optional[str] = None,
    task_description: Optional[str] = None,
    task_datetime: Optional[datetime] = None,
) -> Dict[str, Any]:
    """Update an existing calendar event.
    
    Args:
        event_id: Google Calendar event ID
        task_title: Updated task title
        task_description: Updated task description
        task_datetime: Updated task datetime
    
    Returns:
        Dict with 'success' (bool) and 'message' (str).
    """
    service = _get_calendar_service()
    if not service:
        return {
            "success": False,
            "message": "Google Calendar service not configured.",
        }
    
    try:
        event = service.events().get(
            calendarId="primary",
            eventId=event_id,
        ).execute()
        
        if task_title:
            event["summary"] = task_title
        if task_description:
            event["description"] = task_description
        if task_datetime:
            end_time = task_datetime + timedelta(hours=1)
            event["start"] = {
                "dateTime": task_datetime.isoformat(),
                "timeZone": "UTC",
            }
            event["end"] = {
                "dateTime": end_time.isoformat(),
                "timeZone": "UTC",
            }
        
        service.events().update(
            calendarId="primary",
            eventId=event_id,
            body=event,
        ).execute()
        
        logger.info(f"Successfully updated calendar event: {event_id}")
        return {
            "success": True,
            "message": "Calendar event updated.",
        }
    
    except Exception as e:
        logger.error(f"Failed to update calendar event: {e}")
        return {
            "success": False,
            "message": f"Failed to update calendar event: {str(e)}",
        }


def delete_calendar_event(event_id: str) -> Dict[str, Any]:
    """Delete a calendar event.
    
    Args:
        event_id: Google Calendar event ID
    
    Returns:
        Dict with 'success' (bool) and 'message' (str).
    """
    service = _get_calendar_service()
    if not service:
        return {
            "success": False,
            "message": "Google Calendar service not configured.",
        }
    
    try:
        service.events().delete(
            calendarId="primary",
            eventId=event_id,
        ).execute()
        
        logger.info(f"Successfully deleted calendar event: {event_id}")
        return {
            "success": True,
            "message": "Calendar event deleted.",
        }
    
    except Exception as e:
        logger.error(f"Failed to delete calendar event: {e}")
        return {
            "success": False,
            "message": f"Failed to delete calendar event: {str(e)}",
        }
