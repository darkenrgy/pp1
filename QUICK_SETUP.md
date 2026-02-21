# Quick Setup - Google Calendar Integration

## ⏱️ 5 Minute Checklist

- [ ] Read: `docs/GOOGLE_CALENDAR_SETUP.md`
- [ ] Create: Google Cloud Project
- [ ] Enable: Google Calendar API  
- [ ] Create: Service Account
- [ ] Download: JSON key file
- [ ] Rename: → `service-account.json`
- [ ] Place: In `d:\pp1\` directory
- [ ] Restart: Backend (if running)
- [ ] Test: Create task with date
- [ ] ✅ Done!

## 🔧 Setup Link

**Follow this guide** (complete step-by-step):
```
docs/GOOGLE_CALENDAR_SETUP.md
```

## 📍 Service Account File

Place your Google service account JSON here:
```
d:\pp1\service-account.json
```

## ✅ Verification Checklist

After setup, test with:
1. Go to `http://localhost:5173`
2. Create task: *"Call John tomorrow at 3pm"*
3. See green **"Calendar Synced"** badge ✓
4. Check Google Calendar for event ✓
5. Hear confirmation: *"Great! I've added 'call john' to your calendar"* ✓

## 🚀 Status

```
Frontend:  ✅ Ready (showing sync badges + voice feedback)
Backend:   ✅ Ready (auto-syncing tasks)
API:       ✅ Ready (Google Calendar service configured)
Packages:  ✅ Installed (google-api-python-client)
Docs:      ✅ Available (GOOGLE_CALENDAR_SETUP.md)
```

**Awaiting**: Your Google Cloud credentials (`service-account.json`)

## 📱 How It Works

```
You:    "Add meeting Friday at 9am"
        ↓
App:    Creates task + Auto-adds to calendar
        ↓
You:    See "Calendar Synced" badge ✓
        ↓
You:    Open Google Calendar → Event there! 📅
```

## ❓ FAQ

**Q: Do I need to login to Google?**
A: No! Service account handles it automatically.

**Q: Which Google account?**
A: `rohitsinghsr2003@gmail.com` (specified in setup)

**Q: What if I don't set it up?**
A: Tasks work normally, just no calendar sync.

**Q: How do I update the calendar file later?**
A: Delete old file, place new `service-account.json`, restart backend.

## 🔒 Security

✅ Service account file is in `.gitignore` (won't commit)
✅ Limited to Calendar API only
✅ Stored locally in your project

---

**Ready?** → Go to `docs/GOOGLE_CALENDAR_SETUP.md` 🚀
