# SmartTask AI Setup Guide

This guide walks you through setting up **SmartTask AI** on Windows, macOS, and Linux.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Automated Setup (Recommended)](#automated-setup-recommended)
  - [Windows](#windows-automated)
  - [macos--linux](#macos--linux-automated)
- [Manual Setup](#manual-setup)
  - [1) Clone and open project](#1-clone-and-open-project)
  - [2) Backend setup](#2-backend-setup)
  - [3) Frontend setup](#3-frontend-setup)
  - [4) Download models](#4-download-models)
  - [5) Seed demo data (optional)](#5-seed-demo-data-optional)
- [Environment Variables](#environment-variables)
- [Run the Application](#run-the-application)
- [Test the Installation](#test-the-installation)
- [Troubleshooting](#troubleshooting)
- [Screenshots (Placeholders)](#screenshots-placeholders)
- [Next Steps](#next-steps)
- [Official Documentation Links](#official-documentation-links)

---

## Prerequisites

Install the following tools before setup:

- **Python**: 3.10+
- **Node.js**: 18+
- **npm**: bundled with Node.js
- **Git**: latest stable

Verify versions:

```bash
python --version
node --version
npm --version
git --version
```

> [!TIP]
> You can run the system checker script anytime:
>
> ```bash
> python scripts/check_system.py
> ```

---

## Automated Setup (Recommended)

### Windows (Automated)

From project root:

```bat
scripts\setup.bat
```

### macOS / Linux (Automated)

From project root:

```bash
chmod +x scripts/setup.sh
./scripts/setup.sh
```

> [!WARNING]
> On some systems, `python` may point to Python 2. Use `python3` where needed.

---

## Manual Setup

### 1) Clone and open project

```bash
git clone <your-repo-url>
cd pp1
```

### 2) Backend setup

#### Windows (PowerShell)

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip setuptools wheel
pip install -r requirements.txt
python -m spacy download en_core_web_sm
Copy-Item .env.example .env -ErrorAction SilentlyContinue
cd ..
```

#### macOS/Linux (bash/zsh)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip setuptools wheel
pip install -r requirements.txt
python -m spacy download en_core_web_sm
cp -n .env.example .env
cd ..
```

### 3) Frontend setup

```bash
cd frontend
npm install
```

Create frontend env file if missing:

```bash
# macOS/Linux
echo "VITE_API_BASE_URL=http://localhost:5000/api" > .env
```

```powershell
# Windows PowerShell
"VITE_API_BASE_URL=http://localhost:5000/api" | Out-File -Encoding ascii .env
```

Return to project root:

```bash
cd ..
```

### 4) Download models

```bash
python scripts/download_models.py
```

Optional model selection:

```bash
python scripts/download_models.py --spacy --transformers
```

### 5) Seed demo data (optional)

```bash
python scripts/seed_demo_data.py
```

Clear existing records before seeding:

```bash
python scripts/seed_demo_data.py --clear
```

---

## Environment Variables

Backend variables are defined in `backend/.env.example`.

| Variable | Example | Purpose |
|---|---|---|
| `FLASK_APP` | `app.py` | Flask entry module |
| `FLASK_ENV` | `development` | Runtime environment |
| `SECRET_KEY` | `your-secret-key-change-in-production` | Session/signing security key |
| `DATABASE_URL` | `sqlite:///../../data/smarttask.db` | Database connection string |
| `SPACY_MODEL` | `en_core_web_sm` | SpaCy model name |
| `TRANSFORMERS_MODEL` | `facebook/bart-large-mnli` | Transformer model for intent classification |
| `MAX_CONVERSATION_HISTORY` | `50` | Context message retention limit |
| `INSIGHTS_MIN_TASKS` | `5` | Minimum tasks required to generate insights |

Frontend variables (`frontend/.env`):

| Variable | Example | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:5000/api` | Frontend API base URL |

> [!WARNING]
> Never commit real production secrets to source control.

---

## Run the Application

### Terminal 1: Start backend

#### Windows

```powershell
cd backend
.venv\Scripts\Activate.ps1
python app.py
```

#### macOS/Linux

```bash
cd backend
source .venv/bin/activate
python app.py
```

Backend runs on: `http://localhost:5000`

### Terminal 2: Start frontend

```bash
cd frontend
npm run dev
```

Frontend runs on: `http://localhost:5173`

---

## Test the Installation

### 1) Health endpoint

```bash
curl http://localhost:5000/api/health
```

Expected response includes:

```json
{
  "status": "healthy",
  "message": "SmartTask AI is running",
  "version": "1.0.0"
}
```

### 2) Frontend loads

Open `http://localhost:5173` and confirm:

- Header shows **SmartTask AI**
- Chat tab renders welcome message
- Tasks tab renders task list (or empty state)

### 3) Optional diagnostics

```bash
python scripts/check_system.py
```

---

## Troubleshooting

### Python package install errors

- Ensure Python version is 3.10+
- Upgrade pip tooling:

```bash
python -m pip install --upgrade pip setuptools wheel
```

### SpaCy model not found

```bash
python -m spacy download en_core_web_sm
```

### Node modules issues

```bash
cd frontend
rm -rf node_modules package-lock.json   # use PowerShell equivalents on Windows
npm install
```

### Port already in use

- Backend default: `5000`
- Frontend default: `5173`
- Stop conflicting process or change port settings.

### CORS/API errors in frontend

- Verify backend is running on `http://localhost:5000`
- Verify `frontend/.env` has:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

### SQLite/database issues

- Ensure `data/` directory exists
- Ensure app has write permissions to `data/smarttask.db`

---

## Screenshots (Placeholders)

Add screenshots here when available:

1. **Main Dashboard**
	- `![Dashboard](./assets/dashboard-placeholder.png)`
2. **Chat Interaction**
	- `![Chat](./assets/chat-placeholder.png)`
3. **Tasks View**
	- `![Tasks](./assets/tasks-placeholder.png)`
4. **Insights Panel**
	- `![Insights](./assets/insights-placeholder.png)`

---

## Next Steps

1. Run seed script to generate demo tasks:

```bash
python scripts/seed_demo_data.py --clear
```

2. Explore API endpoints:

- `GET /api/health`
- `POST /api/chat`
- `GET /api/tasks`
- `GET /api/insights`

3. Add automated tests:

```bash
cd backend
pytest
```

4. Prepare deployment configuration (env vars, production server, CI/CD).

---

## Official Documentation Links

- Flask: https://flask.palletsprojects.com/
- Flask-CORS: https://flask-cors.readthedocs.io/
- SQLAlchemy: https://docs.sqlalchemy.org/
- SpaCy: https://spacy.io/usage
- Hugging Face Transformers: https://huggingface.co/docs/transformers
- React: https://react.dev/
- Vite: https://vitejs.dev/
- Tailwind CSS: https://tailwindcss.com/docs
- Node.js: https://nodejs.org/

