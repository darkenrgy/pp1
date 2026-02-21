# Email Reminder Setup Guide

## Quick Start

Your email address has been configured in `.env`:

```
SENDER_EMAIL=rohitsinghrs12102003@gmail.com
SENDER_PASSWORD=
```

## Getting Gmail App Password

To enable email reminders, follow these steps:

### Step 1: Enable 2-Factor Authentication

1. Go to [Google Account Security](https://myaccount.google.com/security)
2. Find "2-Step Verification" section
3. Click "Get started" and follow the prompts
4. Verify your phone number and confirm

### Step 2: Generate App Password

1. Go to [App Passwords](https://myaccount.google.com/apppasswords)
   - (or navigate to Security → App passwords)
2. Select:
   - **App**: Mail
   - **Device**: Windows Computer (or your device type)
3. Click "Generate"
4. Google will show a 16-character password
5. Copy the password (without spaces)

### Step 3: Add Password to .env

Edit `.env` file in the project root:

```bash
SENDER_EMAIL=rohitsinghrs12102003@gmail.com
SENDER_PASSWORD=your-16-character-app-password
```

Replace `your-16-character-app-password` with the password Google generated (it will look like: `abcd efgh ijkl mnop`)

### Step 4: Restart Backend

Kill the Flask process and restart:

```bash
# PowerShell
$conn = Get-NetTCPConnection -LocalPort 5000
Stop-Process -Id $conn.OwningProcess -Force
python backend/app.py
```

## Testing Email Reminders

### Method 1: Via Task Form (Frontend)

1. Open SmartTask AI
2. Click "Tasks" tab → "+ Create Task"
3. Fill in task details
4. Check "Send email reminder"
5. Enter your email in the email field
6. Set a datetime (at least 1 hour in future)
7. Click "Create Task"

### Method 2: Via API

```bash
curl -X POST http://localhost:5000/api/tasks \
  -H "Content-Type: application/json" \
  -d '{
    "description": "Test email reminder",
    "task_type": "meeting",
    "priority": "high",
    "status": "pending",
    "user_id": "default_user",
    "datetime": "2026-02-21T18:00:00",
    "email_reminder": true,
    "email_address": "rohitsinghrs12102003@gmail.com"
  }'
```

### Method 3: Via Chat

```
"Schedule a meeting tomorrow at 3pm with email reminder to rohitsinghrs12102003@gmail.com"
```

## Troubleshooting

### Email Not Sending

1. **Check Gmail logs**: [Security Checkup](https://myaccount.google.com/security)
2. **Verify app password**: Make sure you have 16 characters (no spaces)
3. **Check email address**: Ensure it's correct in the task
4. **Check backend logs**: Look for error messages when creating task
5. **Restart backend**: Kill and restart Flask process after .env changes

### "Less Secure Apps" Error

If using an old Gmail account:
1. Go to [Less Secure App Access](https://myaccount.google.com/lesssecureapps)
2. Turn "ON" if available
3. OR use App Password (recommended) instead

### SMTP Connection Error

- Verify `SMTP_HOST=smtp.gmail.com`
- Verify `SMTP_PORT=587`
- Check your internet connection
- Try from a different network

## Email Reminder Features

Once configured, the system will:

✅ Send reminder emails 24 hours before task deadline
✅ Include rich HTML formatting with task details
✅ Show task type, priority, location, people involved
✅ Provide clickable link back to SmartTask
✅ Support multiple email addresses per task

## Example Email

**Subject**: "📅 Task Due in 2 hours: Schedule meeting with Alice"

**Content**:
```
Meeting
High Priority
Due: Friday, February 21, 2026 at 2:00 PM
Location: Conference Room A
People: Alice

View this task in SmartTask: http://localhost:5173

---
SmartTask AI - Your personal task management assistant
```

## Configuration Reference

| Setting | Default | From .env? | Notes |
|---------|---------|-----------|-------|
| SENDER_EMAIL | smarttask@example.com | ✅ | Your Gmail address |
| SENDER_PASSWORD | (empty) | ✅ | App-specific password (16 chars) |
| SMTP_HOST | smtp.gmail.com | ✅ | Gmail SMTP server |
| SMTP_PORT | 587 | ✅ | TLS port |

## Support

If emails still don't send:

1. Check backend console for error messages
2. Verify the email service is enabled (SENDER_PASSWORD must be set)
3. Review the EmailService logs in backend output
4. Try creating a simpler task with just description + email reminder

---

**Email configured**: rohitsinghrs12102003@gmail.com ✅
**Next step**: Add app password to `.env` file and restart backend
