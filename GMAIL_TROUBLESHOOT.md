# Gmail App Password Not Available - Solutions

## Why You See This Error

This usually happens if:
- ❌ 2-Step Verification is NOT enabled on your account
- ❌ Your account is a Business/Workspace account
- ❌ Your account has security restrictions
- ❌ Account is outside supported regions

## Solution 1: Enable 2-Step Verification First (Recommended)

**Steps:**

1. Go to [Google Account Security](https://myaccount.google.com/security)
2. Look for **"2-Step Verification"** section
3. Click **"Get started"** or **"Enable"**
4. Follow the prompts to verify using your phone
5. **Once completed**, go to [App Passwords](https://myaccount.google.com/apppasswords)
6. Now you should see the option to generate app passwords

## Solution 2: If 2FA Still Not Available

Your Gmail account may have restrictions. Try these alternatives:

### Option A: Use "Less Secure App Access"

1. Go to [Less Secure App Access](https://myaccount.google.com/lesssecureapps)
2. Turn **"ON"** if available
3. Use your actual Gmail password in `.env`:

```
SENDER_EMAIL=rohitsinghrs12102003@gmail.com
SENDER_PASSWORD=your-actual-gmail-password
```

### Option B: Use Gmail SMTP with Different Method

Update `.env` for Gmail SMTP:

```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SENDER_EMAIL=rohitsinghrs12102003@gmail.com
SENDER_PASSWORD=your-actual-gmail-password
```

### Option C: Use Alternative Email Provider

If Gmail is restricted, use another service:

**For Outlook/Hotmail:**
```
SMTP_HOST=smtp-mail.outlook.com
SMTP_PORT=587
SENDER_EMAIL=your-outlook@outlook.com
SENDER_PASSWORD=your-password
```

**For Yahoo:**
```
SMTP_HOST=smtp.mail.yahoo.com
SMTP_PORT=587
SENDER_EMAIL=your-email@yahoo.com
SENDER_PASSWORD=your-app-password
```

## Solution 3: Disable Email Reminders Temporarily

If you want to test SmartTask without email reminders:

1. Leave `SENDER_PASSWORD` empty in `.env`
2. Tasks can still be created without email
3. Email service will simply skip sending reminders

**Current .env:**
```
SENDER_EMAIL=rohitsinghrs12102003@gmail.com
SENDER_PASSWORD=
```

Tasks will still work - just no email reminders.

## Solution 4: Use Environment Variables Directly (Windows)

Instead of `.env` file, set environment variables:

**PowerShell:**
```powershell
$env:SENDER_EMAIL="rohitsinghrs12102003@gmail.com"
$env:SENDER_PASSWORD="your-password"
$env:SMTP_HOST="smtp.gmail.com"
$env:SMTP_PORT="587"
```

**Then restart backend:**
```powershell
cd d:\pp1
python backend/app.py
```

## Testing Without Email

The system works perfectly fine without email reminders:

1. ✅ Create tasks via chat
2. ✅ Create tasks via form
3. ✅ Automatic task type detection
4. ✅ All features except email reminders

You can always add email later once you resolve the Gmail access issue.

## Quick Test: Is Email Service Ready?

Run this command to check:

```powershell
Invoke-WebRequest "http://localhost:5000/api/tasks" `
  -Method Post `
  -Body '{"description":"Test task","task_type":"work","user_id":"test"}' `
  -ContentType "application/json" `
  -UseBasicParsing | Select-Object -ExpandProperty Content
```

## Recommended Next Step

1. **Check if Less Secure Apps is available:**
   - Go to https://myaccount.google.com/lesssecureapps
   - If you see the toggle, use Option A above

2. **If that's not available either:**
   - Use a different email provider (Outlook, Yahoo, etc.)
   - Or just skip email reminders for now

3. **Still having issues?**
   - The system works great without email
   - Just leave SENDER_PASSWORD empty
   - Focus on other SmartTask features

---

**Current Status**: 
- ✅ Backend running
- ✅ Frontend ready
- ✅ Tasks work without email
- ⏳ Email reminders: Waiting for Gmail access or alternative solution
