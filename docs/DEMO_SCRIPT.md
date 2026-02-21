# SmartTask AI Hackathon Demo Script

**Total target duration:** ~8–10 minutes (core live demo: 5 minutes)

---

## 0:00–0:30 — Introduction (30 seconds)

### Talking points

- “Hi everyone, we’re presenting **SmartTask AI**, an intelligent task assistant that turns natural language into structured tasks and actionable productivity insights.”
- “In this demo, you’ll see task creation from plain English, entity extraction, contextual memory, and AI-generated patterns from your workflow.”

### Slide suggestion

- **Slide 1:** Title slide (`SmartTask AI`) + one-line value proposition.

---

## 0:30–1:15 — Problem Statement

### Talking points

- “Most people capture tasks in chat apps, notes, and their heads—but not in structured systems.”
- “Traditional task apps require manual form-filling, and users abandon them.”
- “Teams also miss patterns: when they’re most productive, what repeats, and what gets delayed.”

### Slide suggestion

- **Slide 2:** Problem bullets:
	- Friction to capture tasks
	- Context gets lost
	- No intelligent insights

---

## 1:15–2:00 — Solution Overview

### Talking points

- “SmartTask AI combines a Flask backend + React frontend + NLP pipeline.”
- “Users chat naturally; we extract intent/entities, store tasks, maintain conversation context, and generate insights.”
- “The result is a low-friction assistant that streamlines workflow.”

### Slide suggestion

- **Slide 3:** Product overview screenshot (chat + tasks + insights panels).

---

## 2:00–7:00 — Live Demo Flow (5 minutes)

> [!TIP]
> Keep backend and frontend pre-running before stage time:
>
> - Backend: `http://localhost:5000`
> - Frontend: `http://localhost:5173`

### 2:00–3:00 — 1) Natural Language Input Demo

#### Exact phrase to type

```text
Remind me to call mom tomorrow at 3pm. It’s important.
```

#### Expected response highlights

- Assistant confirmation: “ Got it! I've created a task...”
- Includes action (`call`), datetime (`Tomorrow at 3:00 PM`), people (`mom`), priority (`high/important`)
- New task appears in task list

#### Talking points

- “No forms. One sentence becomes a structured task.”
- “Priority and time are inferred automatically.”

### 3:00–3:45 — 2) Entity Extraction Visualization

#### Exact phrase to type

```text
Schedule team meeting with Alice and Bob on Friday at 2pm in Conference Room A.
```

#### Expected response highlights

- Entity card shows:
	- Action: schedule/meet
	- Date/time: Friday 2:00 PM
	- People: Alice, Bob
	- Location: Conference Room A

#### Talking points

- “We expose extracted NLP entities so users can trust and verify what the AI understood.”

### 3:45–4:45 — 3) AI Insights Showcase

#### Demo action

- Switch to **Insights** panel
- Click **Refresh** if needed

#### Expected insights

- Time pattern (e.g., “You schedule most tasks in the afternoon”)
- Completion rate card with progress bar
- Recurring pattern (if seeded/demo data exists)

#### Talking points

- “Insights convert task logs into behavior intelligence: trends, completion discipline, and repetition patterns.”

### 4:45–5:45 — 4) Conversational Context Demo

#### Exact phrase sequence

```text
Update it to next Monday at 4pm.
```

Then:

```text
Mark that as high priority.
```

#### Expected response highlights

- Assistant resolves references like “it” and “that” using last task context
- Confirms update intent contextually

#### Talking points

- “SmartTask AI remembers context across turns, so follow-ups feel natural instead of repetitive.”

---

## 7:00–7:45 — Technical Highlights

### Talking points

- “Intent classification uses Hugging Face `facebook/bart-large-mnli`.”
- “Entity extraction uses SpaCy + date parsing + custom heuristics.”
- “Task/Conversation data is persisted via Flask + SQLAlchemy + SQLite.”
- “Frontend uses React + Vite + Tailwind for fast, responsive UX.”

### Slide suggestion

- **Slide 4:** Technical stack matrix (Frontend / Backend / AI / Data).

---

## 7:45–8:30 — Architecture Overview

### Talking points

- “Chat request hits `/api/chat`.”
- “NLP pipeline returns intent/entities/confidence.”
- “Conversation manager generates contextual response.”
- “Tasks and conversations persist to DB.”
- “Insights engine analyzes patterns via counters + ML helpers.”

### Slide suggestion

- **Slide 5:** Architecture diagram (Client → API Routes → Services → DB + Models).

---

## 8:30–9:00 — Future Roadmap

### Talking points

- Multi-user auth and role-based dashboards
- Calendar integrations (Google/Outlook)
- Voice input + mobile app
- Proactive reminders and weekly planning assistant
- Retrieval-augmented memory for long-term context

### Slide suggestion

- **Slide 6:** Roadmap timeline (Now / Next / Later).

---

## Q&A Preparation

### Likely question: “How is this different from a normal to-do app?”

Suggested answer:

> “Traditional apps are manual and static. SmartTask AI is conversational, context-aware, and insight-driven—it transforms unstructured language into structured action and learns behavioral patterns over time.”

### Likely question: “How accurate is extraction?”

Suggested answer:

> “We combine transformer-based intent detection with deterministic rules for dates, priority, and entities. We also surface extracted data visibly so users can verify and correct quickly.”

### Likely question: “Can it scale beyond SQLite?”

Suggested answer:

> “Yes. SQLAlchemy keeps the data layer portable, so migrating to Postgres/MySQL is straightforward with configuration changes and migrations.”

### Likely question: “What if AI model loading fails?”

Suggested answer:

> “The app has graceful fallbacks and setup scripts for model checks and downloads. It remains operational and can continue basic flows.”

---

## Backup Plan (If Live Demo Fails)

### Scenario A — Backend not responding

1. Show pre-recorded walkthrough clip (30–60 seconds)
2. Switch to API docs and architecture slides
3. Run health check quickly:

```bash
curl http://localhost:5000/api/health
```

### Scenario B — Model not loaded

1. Explain fallback behavior briefly
2. Use seeded sample outputs/screenshots
3. Mention setup command:

```bash
python scripts/download_models.py
```

### Scenario C — Frontend issue

1. Demonstrate endpoints from terminal with cURL
2. Show `POST /api/chat` and `GET /api/tasks`

```bash
curl -X POST http://localhost:5000/api/chat \
	-H "Content-Type: application/json" \
	-d '{"message":"Remind me to email Sarah tomorrow morning"}'
```

---

## Quick Demo Input Bank (Tested-style Prompts)

Use these if you need alternates during Q&A:

1. `Remind me to email Sarah tomorrow morning.`
2. `Set up a project sync with John on Wednesday at 10am.`
3. `Buy groceries this evening.`
4. `Move that to Friday at 4pm.`
5. `Show me what I still need to do.`

Expected behavior:

- Task creation for actionable prompts
- Entity extraction cards for time/people/location
- Context-aware follow-up understanding for pronoun references

