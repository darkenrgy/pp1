# SmartTask AI Architecture

## 1) High-Level System Architecture

```mermaid
flowchart LR
    U[User Browser] --> FE[React + Vite Frontend]
    FE -->|HTTP /api| API[Flask API Layer]

    subgraph Backend
      API --> CHAT[chat routes]
      API --> TASKS[tasks routes]
      API --> INSIGHTS[insights routes]

      CHAT --> NLP[NLPPipeline Service]
      CHAT --> CM[ConversationManager Service]
      INSIGHTS --> IE[InsightsEngine Service]

      TASKS --> ORM[SQLAlchemy Models]
      CHAT --> ORM
      INSIGHTS --> ORM
    end

    ORM --> DB[(SQLite smarttask.db)]

    NLP --> SPACY[SpaCy en_core_web_sm]
    NLP --> HF[Transformers facebook/bart-large-mnli]
```

## 2) Component Breakdown

### Frontend (React component hierarchy)

```mermaid
graph TD
    App --> Header[Header]
    App --> Sidebar[Insights Sidebar]
    App --> Main[Main Content]

    Sidebar --> InsightsPanel
    InsightsPanel --> InsightCard

    Main --> Tabs[Chat/Tasks Tabs]
    Tabs --> ChatInterface
    Tabs --> TaskList

    ChatInterface --> MessageBubble
    ChatInterface --> MessageInput
    ChatInterface --> TypingIndicator
    MessageBubble --> EntityCard

    TaskList --> TaskCard
```

### Backend (Flask modules)

- App bootstrap
  - app.py (factory + route registration + health/root endpoints)
- Configuration
  - config.py (base/dev/prod/test settings)
- Database
  - database/db.py (SQLAlchemy init + table creation)
- Models
  - models/task.py
  - models/conversation.py
- Services
  - services/nlp_pipeline.py
  - services/conversation_manager.py
  - services/insights_engine.py
- API routes
  - routes/chat.py
  - routes/tasks.py
  - routes/insights.py

### Database schema

```mermaid
erDiagram
    TASKS ||--o{ CONVERSATIONS : "linked via task_id"

    TASKS {
      int id PK
      string user_id
      text description
      string action
      datetime datetime
      datetime created_at
      datetime updated_at
      datetime completed_at
      string priority
      string status
      string category
      json people
      string location
      text notes
      float confidence
    }

    CONVERSATIONS {
      int id PK
      string user_id
      string role
      text content
      datetime timestamp
      int task_id FK
      json entities
    }
```

### ML models used

- SpaCy: en_core_web_sm
  - Purpose: tokenization, POS tagging, NER (people/location), linguistic parsing
- Hugging Face Transformers: facebook/bart-large-mnli
  - Purpose: zero-shot intent classification
- Scikit-learn + NumPy
  - Purpose: pattern analysis utilities in insights service (for example clustering support)

## 3) Data Flow Diagrams

### A) User message to response flow

```mermaid
sequenceDiagram
    participant User
    participant FE as Frontend
    participant ChatAPI as /api/chat
    participant NLP as NLPPipeline
    participant CM as ConversationManager
    participant DB as SQLite

    User->>FE: Send message
    FE->>ChatAPI: POST /api/chat {message}
    ChatAPI->>NLP: process(text)
    NLP-->>ChatAPI: intent + entities + confidence
    ChatAPI->>CM: handle_message(user_id, text, nlp_result)
    CM-->>ChatAPI: assistant response
    ChatAPI->>DB: Save conversation records
    ChatAPI-->>FE: message + entities + optional task
    FE-->>User: Render response + entity/task cards
```

### B) Task creation flow

```mermaid
sequenceDiagram
    participant FE as Frontend
    participant ChatAPI as /api/chat
    participant DB as Task Model

    FE->>ChatAPI: POST /api/chat
    ChatAPI->>ChatAPI: intent == create_task?
    ChatAPI->>DB: INSERT task
    ChatAPI->>DB: INSERT user+assistant conversations
    ChatAPI-->>FE: task payload included
    FE->>FE: Update task state optimistically
```

### C) Insights generation flow

```mermaid
sequenceDiagram
    participant FE as Frontend
    participant IAPI as /api/insights
    participant IE as InsightsEngine
    participant DB as Task Model

    FE->>IAPI: GET /api/insights
    IAPI->>IE: generate_insights(default_user)
    IE->>DB: Query user tasks
    IE->>IE: time/category/completion/recurring analysis
    IE-->>IAPI: insight list
    IAPI-->>FE: insight cards data
```

## 4) Component Interaction Diagram

```mermaid
flowchart TD
    ChatInterface --> chatService
    TaskList --> taskService
    InsightsPanel --> insightsService

    chatService --> apiClient[api.js Axios Client]
    taskService --> apiClient
    insightsService --> apiClient

    apiClient --> FlaskRoutes[Flask Blueprints]
    FlaskRoutes --> Services[Backend Services]
    Services --> Models[SQLAlchemy Models]
    Models --> SQLite[(SQLite DB)]
```

## 5) Deployment Architecture

```mermaid
flowchart LR
    Client[Browser / SPA] --> FEHost[Static Host or Vite Dev Server]
    FEHost --> APIServer[Flask App Server]
    APIServer --> ModelCache[Local ML Model Cache]
    APIServer --> DataVolume[(Persistent data/smarttask.db)]

    subgraph Optional Production Upgrades
      APIServer --> RDBMS[(PostgreSQL/MySQL)]
      APIServer --> Queue[Background Job Queue]
      APIServer --> Obs[Logs + Monitoring]
    end
```

## 6) Technology Decisions

| Layer | Tech | Why it was chosen |
|---|---|---|
| Frontend | React + Vite | Fast DX, component model, simple SPA architecture |
| Styling | Tailwind CSS | Rapid, consistent utility-first styling |
| Backend API | Flask | Lightweight, easy blueprint/service separation |
| ORM | SQLAlchemy | Flexible model layer and DB portability |
| Database | SQLite | Zero-setup local development and demos |
| NLP parsing | SpaCy | Reliable NER/POS and lightweight local inference |
| Intent classification | Transformers BART MNLI | Strong zero-shot classification baseline |
| Insights/ML utils | Scikit-learn + NumPy | Proven tooling for analytics/pattern operations |

## 7) Design Patterns Used

- Application Factory Pattern
  - Flask app creation with configurable environments
- Blueprint Modularization
  - API split by domain: chat, tasks, insights
- Service Layer Pattern
  - Business logic separated from route handlers
- Repository-like ORM usage
  - Query/update logic centered around SQLAlchemy models
- Context Memory Pattern
  - ConversationManager stores lightweight per-user conversational context
- Adapter Pattern (Frontend services)
  - Axios API client centralizes HTTP concerns and error normalization

## 8) Scalability Considerations

- Replace SQLite with managed RDBMS for multi-user concurrency
- Move model loading to shared startup workers to reduce cold-start overhead
- Add request queue/background workers for heavy NLP or batch insights
- Add caching layer for repeated insight reads
- Horizontal API scaling behind a reverse proxy/load balancer
- Introduce auth + user partitioning to isolate tenant data

## 9) Security Considerations

- Store secrets in environment variables (never hard-code production keys)
- Enforce strict CORS origin policy in production
- Validate and sanitize all input payloads
- Add authentication and authorization for all user data endpoints
- Use HTTPS/TLS in production deployments
- Add rate-limiting for chat endpoints to protect model resources
- Protect against injection via parameterized ORM queries (already leveraged by SQLAlchemy)
- Add audit logging for task and conversation mutations

## 10) Notes for Future Evolution

- Introduce API versioning (/api/v1)
- Add formal migration tooling for schema evolution
- Add observability stack (structured logs, traces, metrics)
- Add model registry/version tracking for NLP components
