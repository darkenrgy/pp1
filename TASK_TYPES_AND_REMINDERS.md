# SmartTask AI - Task Types & Email Reminders Guide

## Overview

SmartTask AI now supports task type categorization (call, meeting, email, shopping, etc.) and email reminder notifications. These features help you organize tasks better and receive email notifications for important tasks.

## Task Types Available

The following task types are supported:

| Type | Icon | Use Cases |
|------|------|-----------|
| **Call** | 📞 | Phone calls, client calls, support calls |
| **Meeting** | 📋 | Team meetings, one-on-ones, presentations |
| **Conference** | 🎤 | Conferences, seminars, summits |
| **Visit** | 🚗 | Office visits, appointments, meetings in person |
| **Dinner** | 🍽️ | Dinner dates, food events, celebrations |
| **Lunch** | 🍽️ | Lunch breaks, lunch meetings, meal plans |
| **Email** | 📧 | Email messages, correspondence, reports |
| **Work** | 💼 | Work tasks, projects, deliverables |
| **Personal** | 👤 | Personal errands, self-care, hobbies |
| **Shopping** | 🛒 | Grocery shopping, purchases, errands |
| **Travel** | ✈️ | Trips, flights, commuting, relocations |
| **Health** | 🏥 | Doctor appointments, fitness, wellness |
| **Other** | 📌 | Miscellaneous tasks (default) |

## Creating Tasks with Task Types

### Method 1: Using Chat (Automatic Detection)

Simply describe what you want to do, and SmartTask AI will automatically detect the task type:

**Examples:**
- "Call Alice tomorrow" → Detected as **Call**
- "Schedule a meeting with the team next Tuesday" → Detected as **Meeting**
- "Send email to manager by Friday" → Detected as **Email**
- "Lunch with Bob on Wednesday at noon" → Detected as **Lunch**
- "Shopping at the mall Sunday" → Detected as **Shopping**

Smart detection looks for keywords in your message:
- **Call**: call, phone, dial, ring
- **Meeting**: meeting, meet, conference call, standup
- **Email**: email, mail, send email, compose
- **Lunch**: lunch, brunch
- **Shopping**: shop, buy, purchase
- **Travel**: travel, fly, trip, journey
- **Health**: doctor, hospital, fitness, workout, exercise
- **Visit**: visit, appointment, checkup
- **Conference**: conference, summit, expo
- **Dinner**: dinner, dine, supper

### Method 2: Manual Creation with Task Form

Click the **"+ Create Task"** button in the Tasks tab to open the task creation form where you can:

1. **Enter Description**: What you need to do
2. **Select Task Type**: Choose from the 13 available types using visual icon buttons
3. **Set Priority**: Low, Normal, or High
4. **Set Due Date/Time**: When you need to complete it
5. **Add Location**: Where the task takes place
6. **Enable Email Reminder**: Get notified via email before deadline

## Email Reminders

### Setting Up Email Reminders

When creating a task (via form):

1. Check the **"Send email reminder"** checkbox
2. Enter your email address
3. The system will send an email reminder 24 hours before the task deadline

### Email Reminder Features

- **Automatic Scheduling**: Reminders are sent up to 24 hours before deadline
- **Rich Formatting**: Emails include task type, priority, location, and people involved
- **Task Links**: Direct link to view task in SmartTask
- **Beautiful Design**: Professional HTML email templates

### Sample Email Content

**Subject**: "📅 Task Due in 2 hours: Schedule meeting with Alice"

**Email includes:**
- Task description
- Task type badge (Meeting)
- Priority level
- Due date and time
- Location (if specified)
- People involved (if specified)
- Direct link to SmartTask

### Configuration

To enable email reminders globally, set environment variables:

```bash
SMTP_HOST=smtp.gmail.com           # SMTP server
SMTP_PORT=587                      # SMTP port
SENDER_EMAIL=your-email@gmail.com  # Sender email address
SENDER_PASSWORD=app-password       # App-specific password
```

For Gmail:
1. Enable 2-factor authentication
2. Generate an app-specific password: https://myaccount.google.com/apppasswords
3. Use that password as `SENDER_PASSWORD`

## API Examples

### Create Task via API

```bash
POST /api/tasks
Content-Type: application/json

{
  "description": "Schedule meeting with Alice",
  "task_type": "meeting",
  "priority": "high",
  "status": "pending",
  "user_id": "default_user",
  "datetime": "2026-02-25T14:00:00",
  "location": "Conference Room A",
  "email_reminder": true,
  "email_address": "user@example.com"
}
```

### Response

```json
{
  "id": 1,
  "description": "Schedule meeting with Alice",
  "task_type": "meeting",
  "priority": "high",
  "status": "pending",
  "user_id": "default_user",
  "datetime": "2026-02-25T14:00:00",
  "location": "Conference Room A",
  "email_reminder": true,
  "email_address": "user@example.com",
  "created_at": "2026-02-21T10:30:00",
  "updated_at": "2026-02-21T10:30:00"
}
```

### Update Task Type via API

```bash
PUT /api/tasks/1
Content-Type: application/json

{
  "task_type": "conference",
  "email_reminder": true,
  "email_address": "newemail@example.com"
}
```

## Frontend Components

### TaskForm Component

New dedicated component for creating tasks with full control over:
- Task type selection (visual icon picker)
- Email reminder configuration
- All task metadata (location, datetime, priority)

Located at: `frontend/src/components/tasks/TaskForm.jsx`

### TaskCard Display

Task cards now show:
- Task type badge (e.g., "Meeting")
- Color-coded priority indicator
- Action verb (e.g., "schedule")
- Clean, organized layout

## Automatic Task Type Detection (Chat)

The NLP pipeline automatically detects task types based on:

1. **Keywords**: Looks for task-type-specific keywords
2. **Action Verbs**: Maps verbs to task types
   - "call" → Call
   - "email" → Email
   - "schedule" → Meeting
   - "book" → Meeting
   - "visit" → Visit
3. **Context**: Considers surrounding words

Examples of automatic detection:

| Message | Detected Type | Confidence |
|---------|--------------|-----------|
| "Call Alice tomorrow" | call | High |
| "Schedule meeting with team" | meeting | High |
| "Send email to boss" | email | High |
| "Dinner with friends Friday" | dinner | Medium |
| "Doctor appointment next week" | visit | High |
| "Buy groceries Sunday" | shopping | High |

## Database Schema

The Task model now includes:

```python
task_type = db.Column(db.String(50), default="other", nullable=False)
email_reminder = db.Column(db.Boolean, default=False, nullable=False)
email_address = db.Column(db.String(255), nullable=True)
```

## Best Practices

1. **Use Specific Types**: Choose the most specific type for better organization
2. **Enable Reminders for Important Tasks**: Set email reminders for high-priority deadlines
3. **Consistent Descriptions**: Use clear descriptions that help with task type detection
4. **Location for In-Person Tasks**: Add location for meeting, visit, and dinner types
5. **People Involved**: Mention people names so they're automatically extracted

## Troubleshooting

### Task Type Not Detected Correctly

- Check if your message uses task-type keywords
- Try rephrasing: "Email the report" instead of "Send the report"
- Manually select task type in task form

### Email Reminders Not Sent

1. Verify SMTP credentials are configured correctly
2. Check if email address is valid
3. Review backend logs for email service errors
4. Ensure task has a future datetime set

### Email Configuration Issues

- For Gmail: Use app-specific password (not your regular password)
- Verify 2-factor authentication is enabled on email account
- Check SMTP host and port settings
- Test with a simple email first

## Examples

### Example 1: Business Call Reminder

**Chat input**: "Call the client at 2pm tomorrow"
**Detected type**: call
**Email reminder**: Automatically suggested (high-priority implied)
**Output**: Task with type=call, priority=normal, date/time=tomorrow 2pm

### Example 2: Team Meeting

**Chat input**: "Schedule team standup for Friday at 9am"
**Detected type**: meeting
**Email reminder**: Optional
**Output**: Task with type=meeting, action=schedule, date/time=Friday 9am

### Example 3: Personal Shopping

**Form input**: Select task type=shopping, add location="Market St"
**Description**: "Buy groceries and supplies"
**Reminder**: Enable email reminder
**Output**: Professional reminder email 24h before

## Future Enhancements

- Recurring task reminders (daily, weekly, monthly)
- SMS reminders in addition to email
- Task templates by type
- Type-specific analytics and insights
- Calendar integration
- Slack/Teams notifications

---

**Last Updated**: February 21, 2026
**Version**: SmartTask AI 1.0.0
