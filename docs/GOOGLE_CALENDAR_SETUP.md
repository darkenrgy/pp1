# Google Calendar Integration Setup

This guide walks through setting up Google Calendar integration for SmartTask AI so tasks automatically sync to your Google Calendar.

## Overview

SmartTask AI uses a **Google Cloud service account** to add tasks to your Google Calendar automatically. When you create a task, it will be added to `rohitsinghsr2003@gmail.com` Google Calendar.

## Setup Steps

### Step 1: Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click **Create Project** (top-left dropdown)
3. Name: `smarttask-ai` (or similar)
4. Click **Create**

### Step 2: Enable Google Calendar API

1. In the Cloud Console, search for **"Google Calendar API"**
2. Click on **Google Calendar API** from results
3. Click **Enable** button
4. Wait for activation (1-2 minutes)

### Step 3: Create Service Account

1. Go to **APIs & Services** → **Credentials** (left sidebar)
2. Click **Create Credentials** → **Service Account**
3. Fill in:
   - **Service account name**: `smarttask-ai`
   - **Service account ID**: auto-generated ✓
4. Click **Create and Continue**
5. **Grant basic Editor role**:
   - Click dropdown under "Grant this service account access to project"
   - Search for **"Editor"**
   - Select **Editor** role
6. Click **Continue** → **Done**

### Step 4: Generate Service Account Key

1. Go back to **APIs & Services** → **Credentials**
2. Under "Service Accounts", click the email you just created
3. Click **Keys** tab (top navigation)
4. Click **Add Key** → **Create new key**
5. Choose **JSON** format
6. Click **Create**
7. A `.json` file will download automatically

### Step 5: Share Calendar with Service Account

1. **From the downloaded JSON file**, copy the value of `"client_email"`
   - It looks like: `smarttask-ai@PROJECT_ID.iam.gserviceaccount.com`

2. Go to [Google Calendar](https://calendar.google.com/)
3. On the left sidebar, find your calendar
4. Click the ⋮ (three dots) menu → **Settings and sharing**
5. Scroll to **Share with specific people or groups**
6. Paste the service account email
7. Select **"Make changes AND manage sharing"** permission
8. Click **Send invite**

### Step 6: Place Credentials File

1. Rename the downloaded `.json` file to: `service-account.json`
2. Move it to the **backend root directory**: `d:\pp1\service-account.json`
   - The backend app will look for it here automatically

### Step 7: Restart Backend (Optional)

If backend is already running, restart it to pick up the new credentials:

```bash
# Kill old process
Stop-Process -Name python -Force

# Restart backend
cd d:\pp1
.\.venv\Scripts\python.exe backend/app.py
```

## Verification

1. Open the app at `http://localhost:5173`
2. Create a new task with a date/time
3. Check if it appears in `rohitsinghsr2003@gmail.com` Google Calendar

You should see a new event created automatically!

## Troubleshooting

### "Google Calendar service not configured"
- ✗ `service-account.json` not found in `d:\pp1/`
- ✓ Verify file path and name are correct
- ✓ Restart backend after placing file

### Event not appearing in calendar
- ✗ Service account not shared with the calendar
- ✓ Go back to Step 5 and verify the service account email is shared
- ✓ Give it a few seconds to sync

### Permission denied errors
- ✗ Service account needs "Make changes AND manage sharing" permission
- ✓ Re-check Step 5 - permission level must be "Editor" equivalent

### "Calendar API not enabled"
- ✗ API not yet activated
- ✓ Go to Cloud Console → APIs & Services → Enabled APIs
- ✓ Verify "Google Calendar API" is in the list
- ✓ If not, enable it via Step 2

## Security Notes

⚠️ **Never commit `service-account.json` to version control!**

The `.gitignore` should already exclude it:
```
service-account.json
*.json~
```

If you accidentally commit it:
1. Delete the key in Google Cloud Console (Credentials → Service Accounts → Keys → Delete)
2. Create a new key and follow setup again
3. Force-delete from git history if needed

## Disabling Google Calendar Sync

To disable automatic calendar syncing:

**Option 1**: Delete the `service-account.json` file
- Tasks will still work normally
- Calendar sync will gracefully skip with a warning log

**Option 2**: Modify backend code
- Remove the `add_task_to_calendar()` call in `backend/routes/tasks.py`

## Next Steps

✓ Tasks will automatically sync to Google Calendar on creation  
✓ Deleting a task in SmartTask AI will also delete it from Google Calendar  
✓ You can edit events directly in Google Calendar  
✓ Demo tasks (starting with `[DEMO]`) are excluded from calendar sync

---

**Questions?** Check the backend logs:
```bash
# Terminal showing backend output
# Look for lines like: "Successfully created calendar event: EVENT_ID"
```
