# 🚀 SmartTask AI - Server Management Scripts

Quick and easy batch files to start, stop, and manage your SmartTask AI servers.

## Files Overview

### 1. **start.bat** - Start All Servers
Launch both backend and frontend servers with one click.

**What it does:**
- ✅ Starts Python backend on port 5000
- ✅ Starts Node.js frontend on port 5173
- ✅ Checks for dependencies and installs if needed
- ✅ Opens two terminal windows (backend + frontend)
- ✅ Displays server URLs and shortcuts

**How to use:**
1. Double-click `start.bat` in the project root
2. Wait 10 seconds for both servers to initialize
3. Open browser to `http://localhost:5173`

**Output you'll see:**
```
Frontend: http://localhost:5173
Backend:  http://localhost:5000/api
Health:   http://localhost:5000/api/health

Demo Controls:
  Ctrl+Shift+D  = Toggle demo panel
  Ctrl+Shift+L  = Load demo data
  Ctrl+Shift+C  = Clear demo data
```

### 2. **shutdown.bat** - Stop All Servers
Gracefully stop both backend and frontend servers.

**What it does:**
- ✅ Stops Node.js frontend server
- ✅ Stops Python backend server
- ✅ Cleans up terminal windows
- ✅ Shows status messages

**How to use:**
1. Double-click `shutdown.bat` in the project root
2. Servers will stop automatically
3. Terminal will close after confirmation

### 3. **dev.bat** - Development Helper Menu
Interactive menu with development utilities.

**What it does:**
- ✅ Check server status (running/stopped)
- ✅ Install Python dependencies (pip)
- ✅ Install frontend dependencies (npm)
- ✅ Reset database (delete all data)
- ✅ View backend logs
- ✅ Check port availability
- ✅ Kill all servers immediately

**How to use:**
1. Double-click `dev.bat` in the project root
2. Choose an option (1-8)
3. Follow the prompts

**Menu Options:**
```
1. Check Server Status      (see if servers are running)
2. Install Python Deps      (setup backend packages)
3. Install Frontend Deps    (setup npm packages)
4. Reset Database           (delete all tasks)
5. View Backend Logs        (see error messages)
6. Check Available Ports    (verify 5000 and 5173)
7. Kill All Servers         (force stop both)
8. Exit                     (close menu)
```

---

## Quick Start Guide

### First Time Setup

1. **Extract/Open the project**
   - Navigate to `d:\pp1\`

2. **Run start.bat**
   ```
   Double-click: start.bat
   ```
   - This will create virtual environments and install dependencies automatically
   - Wait 30 seconds for everything to initialize

3. **Open the app**
   - Browser: `http://localhost:5173`
   - Start chatting with SmartTask AI!

### Daily Usage

```
Morning:   Double-click start.bat       (servers start)
           ↓
Work:      Use app at localhost:5173    (create tasks, chat)
           ↓
Evening:   Double-click shutdown.bat    (servers stop)
```

---

## Troubleshooting

### Ports Already in Use

**Problem:** Error "Address already in use"
```
Check if ports are in use:
1. Run dev.bat
2. Choose option 6 (Check Ports)
3. Kill old processes in option 7
4. Run start.bat again
```

### Backend Won't Start

**Problem:** Backend starts but immediately crashes
```
Options:
1. Run dev.bat → Option 4 (Reset Database)
2. Run dev.bat → Option 2 (Install Python Deps)
3. Check backend logs: dev.bat → Option 5
```

### Frontend Won't Load

**Problem:** `localhost:5173` shows error
```
Options:
1. Run dev.bat → Option 3 (Install Frontend Deps)
2. Check if backend is running: dev.bat → Option 1
3. Clear browser cache (Ctrl+Shift+Delete)
4. Try hard refresh: Ctrl+Shift+R
```

### Need to Start Fresh

```
1. Run shutdown.bat (stop all servers)
2. Run dev.bat → Option 4 (Reset Database)
3. Run start.bat (start fresh)
```

---

## Advanced Usage

### Running Scripts from Command Line

**Start servers:**
```bash
start.bat
```

**Stop servers:**
```bash
shutdown.bat
```

**Open dev menu:**
```bash
dev.bat
```

### Manual Control (Without Batch Files)

**Backend only:**
```bash
cd d:\pp1
.\.venv\Scripts\python.exe backend/app.py
```

**Frontend only:**
```bash
cd d:\pp1\frontend
npm run dev
```

**Stop specific service:**
```bash
taskkill /F /IM python.exe    (stop backend)
taskkill /F /IM node.exe      (stop frontend)
```

---

## File Locations

```
d:\pp1\
├── start.bat              (START - launches both servers)
├── shutdown.bat           (STOP - stops both servers)
├── dev.bat                (UTILITIES - dev menu)
├── backend/
│   ├── app.py            (Flask app entry point)
│   └── requirements.txt   (Python packages)
├── frontend/
│   ├── package.json      (Node dependencies)
│   └── src/              (React code)
└── data/
    └── smarttask.db      (SQLite database)
```

---

## Environment Info

### Requirements
- ✅ Python 3.7+
- ✅ Node.js 14+
- ✅ Windows with PowerShell or Command Prompt
- ✅ Ports 5000, 5173 available

### Ports Used
```
5000  - Backend Flask API
5173  - Frontend Vite Dev Server
```

### Virtual Environment
- Location: `.venv/`
- Created automatically by start.bat on first run

---

## Tips & Tricks

### Speed Up Startup
- Keep both batch files on desktop for quick access
- Create shortcuts to start.bat and shutdown.bat

### Monitor Servers
- Run `dev.bat` → Option 1 regularly to check status
- Logs available in `dev.bat` → Option 5

### Development Workflow
```
1. start.bat              (morning)
2. Make code changes      (throughout day)
3. Refresh localhost:5173 (automatic reload with Vite)
4. shutdown.bat           (evening)
```

### Database Backup
Before resetting database:
```
1. Copy data/smarttask.db to backup location
2. Run dev.bat → Option 4 (reset)
3. Can restore from backup later if needed
```

---

## Common Commands Reference

| Task | Command |
|------|---------|
| Start servers | `start.bat` |
| Stop servers | `shutdown.bat` |
| Dev menu | `dev.bat` |
| Check status | `dev.bat` → Option 1 |
| Reset DB | `dev.bat` → Option 4 |
| View logs | `dev.bat` → Option 5 |
| Kill all | `dev.bat` → Option 7 |

---

## Support

### Getting Help
1. Check backend logs: `dev.bat` → Option 5
2. Verify server status: `dev.bat` → Option 1
3. Check ports: `dev.bat` → Option 6

### Issues?
- Ensure both terminal windows stay open while using the app
- Don't move project directory after first run
- Keep .venv folder intact (contains Python packages)

---

**Enjoy SmartTask AI! 🎉**
