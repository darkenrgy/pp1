# SmartTask AI API Documentation

Base URL:

```text
http://localhost:5000
```

Content type:

```text
application/json
```

---

## OpenAPI (3.0-style) Specification

```yaml
openapi: 3.0.3
info:
	title: SmartTask AI API
	version: 1.0.0
	description: API for chat-based task management, task CRUD operations, and AI insights.
servers:
	- url: http://localhost:5000
paths:
	/api/chat:
		post:
			summary: Send chat message
			description: Process a user message, extract intent/entities, optionally create a task, and return assistant response.
			requestBody:
				required: true
				content:
					application/json:
						schema:
							type: object
							required: [message]
							properties:
								message:
									type: string
									description: User message text.
									example: Remind me to call mom tomorrow at 3pm
								user_id:
									type: string
									description: Optional user identifier.
									default: default_user
			responses:
				'200':
					description: Chat processed successfully.
					content:
						application/json:
							schema:
								type: object
								properties:
									message:
										type: string
									entities:
										type: object
									task:
										oneOf:
											- type: object
											- type: 'null'
									intent:
										type: object
										properties:
											label:
												type: string
											score:
												type: number
												format: float
									confidence:
										type: number
										format: float
				'400':
					description: Missing or empty message.
				'500':
					description: Internal server error.

	/api/chat/history:
		get:
			summary: Get conversation history
			description: Returns latest 50 conversation messages ordered by timestamp descending.
			parameters:
				- in: query
					name: user_id
					required: false
					schema:
						type: string
						default: default_user
			responses:
				'200':
					description: Conversation history list.
					content:
						application/json:
							schema:
								type: array
								items:
									type: object
									properties:
										id:
											type: integer
										user_id:
											type: string
										role:
											type: string
											enum: [user, assistant]
										content:
											type: string
										timestamp:
											type: string
											format: date-time
										task_id:
											oneOf:
												- type: integer
												- type: 'null'
										entities:
											oneOf:
												- type: object
												- type: 'null'
				'500':
					description: Internal server error.

	/api/tasks:
		get:
			summary: List tasks
			description: Returns all tasks for default_user with optional filters.
			parameters:
				- in: query
					name: status
					required: false
					schema:
						type: string
						enum: [pending, completed, cancelled]
				- in: query
					name: priority
					required: false
					schema:
						type: string
						enum: [low, normal, high]
				- in: query
					name: date
					required: false
					schema:
						type: string
						format: date
						example: 2026-02-21
			responses:
				'200':
					description: Task list.
					content:
						application/json:
							schema:
								type: array
								items:
									$ref: '#/components/schemas/Task'
				'400':
					description: Invalid filter value.
				'500':
					description: Internal server error.

		post:
			summary: Create task
			description: Create a new task from request payload.
			requestBody:
				required: true
				content:
					application/json:
						schema:
							type: object
							required: [description]
							properties:
								user_id:
									type: string
								description:
									type: string
								action:
									type: string
								datetime:
									type: string
									format: date-time
								completed_at:
									type: string
									format: date-time
								priority:
									type: string
									enum: [low, normal, high]
								status:
									type: string
									enum: [pending, completed, cancelled]
								category:
									type: string
								people:
									type: array
									items:
										type: string
								location:
									type: string
								notes:
									type: string
								confidence:
									type: number
									format: float
			responses:
				'201':
					description: Task created.
					content:
						application/json:
							schema:
								$ref: '#/components/schemas/Task'
				'400':
					description: Validation error.
				'500':
					description: Internal server error.

	/api/tasks/{id}:
		get:
			summary: Get task
			parameters:
				- in: path
					name: id
					required: true
					schema:
						type: integer
			responses:
				'200':
					description: Task found.
					content:
						application/json:
							schema:
								$ref: '#/components/schemas/Task'
				'404':
					description: Task not found.
				'500':
					description: Internal server error.

		put:
			summary: Update task
			parameters:
				- in: path
					name: id
					required: true
					schema:
						type: integer
			requestBody:
				required: true
				content:
					application/json:
						schema:
							type: object
							description: Partial fields to update.
			responses:
				'200':
					description: Task updated.
					content:
						application/json:
							schema:
								$ref: '#/components/schemas/Task'
				'400':
					description: Validation error.
				'404':
					description: Task not found.
				'500':
					description: Internal server error.

		delete:
			summary: Delete task
			parameters:
				- in: path
					name: id
					required: true
					schema:
						type: integer
			responses:
				'204':
					description: Task deleted.
				'404':
					description: Task not found.
				'500':
					description: Internal server error.

	/api/tasks/{id}/complete:
		patch:
			summary: Mark task as complete
			parameters:
				- in: path
					name: id
					required: true
					schema:
						type: integer
			responses:
				'200':
					description: Task completion updated.
					content:
						application/json:
							schema:
								$ref: '#/components/schemas/Task'
				'404':
					description: Task not found.
				'500':
					description: Internal server error.

	/api/insights:
		get:
			summary: Get insights
			description: Returns AI-generated insights for default_user.
			responses:
				'200':
					description: Insights list.
					content:
						application/json:
							schema:
								type: array
								items:
									type: object
									properties:
										type:
											type: string
										icon:
											type: string
										message:
											type: string
										data:
											type: object
				'500':
					description: Internal server error.

	/api/insights/stats:
		get:
			summary: Get insight statistics
			description: Returns task statistics summary.
			responses:
				'200':
					description: Statistics object.
					content:
						application/json:
							schema:
								type: object
								properties:
									total_tasks:
										type: integer
									completed_tasks:
										type: integer
									pending_tasks:
										type: integer
									completion_rate:
										type: number
										format: float
									tasks_this_week:
										type: integer
									tasks_today:
										type: integer
				'500':
					description: Internal server error.

components:
	schemas:
		Task:
			type: object
			properties:
				id:
					type: integer
				user_id:
					type: string
				description:
					type: string
				action:
					type: string
					nullable: true
				datetime:
					type: string
					format: date-time
					nullable: true
				created_at:
					type: string
					format: date-time
				updated_at:
					type: string
					format: date-time
				completed_at:
					type: string
					format: date-time
					nullable: true
				priority:
					type: string
					enum: [low, normal, high]
				status:
					type: string
					enum: [pending, completed, cancelled]
				category:
					type: string
					nullable: true
				people:
					type: array
					items:
						type: string
					nullable: true
				location:
					type: string
					nullable: true
				notes:
					type: string
					nullable: true
				confidence:
					type: number
					format: float
```

---

## Endpoint Reference with Examples

## Chat API

### POST /api/chat

**Description**

Process a message, classify intent, extract entities, generate assistant response, and optionally create a task.

**Request Body**

```json
{
	"message": "Remind me to call mom tomorrow at 3pm"
}
```

**Success Response (200)**

```json
{
	"message": "✅ Got it! I've created a task:\n• Action: call\n• Description: Remind me to call mom tomorrow at 3pm\n• When: Tomorrow at 3:00 PM\n• People: mom",
	"entities": {
		"action": "call",
		"datetime": "2026-02-22T15:00:00",
		"people": ["mom"],
		"location": null,
		"priority": "normal",
		"description": "Remind me to call mom tomorrow at 3pm"
	},
	"task": {
		"id": 12,
		"user_id": "default_user",
		"description": "Remind me to call mom tomorrow at 3pm",
		"status": "pending",
		"priority": "normal"
	},
	"intent": {
		"label": "create_task",
		"score": 0.93
	},
	"confidence": 0.9
}
```

**Status Codes**

- `200` Success
- `400` Missing/empty `message`
- `500` Internal server error

**Error Response Example**

```json
{
	"error": "Message is required and cannot be empty."
}
```

**cURL**

```bash
curl -X POST http://localhost:5000/api/chat \
	-H "Content-Type: application/json" \
	-d '{"message":"Remind me to call mom tomorrow at 3pm"}'
```

---

### GET /api/chat/history

**Description**

Returns the latest 50 conversation messages (newest first).

**Query Parameters**

- `user_id` (string, optional, default: `default_user`)

**Success Response (200)**

```json
[
	{
		"id": 102,
		"user_id": "default_user",
		"role": "assistant",
		"content": "✅ Got it! I've created a task...",
		"timestamp": "2026-02-21T11:40:00",
		"task_id": 12,
		"entities": null
	},
	{
		"id": 101,
		"user_id": "default_user",
		"role": "user",
		"content": "Remind me to call mom tomorrow at 3pm",
		"timestamp": "2026-02-21T11:39:59",
		"task_id": 12,
		"entities": {
			"action": "call"
		}
	}
]
```

**Status Codes**

- `200` Success
- `500` Internal server error

**cURL**

```bash
curl "http://localhost:5000/api/chat/history?user_id=default_user"
```

---

## Tasks API

### GET /api/tasks

**Description**

List tasks for `default_user` with optional filtering.

**Query Parameters**

- `status` (string): `pending | completed | cancelled`
- `priority` (string): `low | normal | high`
- `date` (string): `YYYY-MM-DD`

**Success Response (200)**

```json
[
	{
		"id": 1,
		"user_id": "default_user",
		"description": "Team meeting at 2pm",
		"action": "meet",
		"datetime": "2026-02-22T14:00:00",
		"created_at": "2026-02-21T11:00:00",
		"updated_at": "2026-02-21T11:00:00",
		"completed_at": null,
		"priority": "high",
		"status": "pending",
		"category": "work",
		"people": ["Alice", "Bob"],
		"location": "Conference Room",
		"notes": "Discuss quarterly roadmap",
		"confidence": 0.88
	}
]
```

**Status Codes**

- `200` Success
- `400` Invalid filter values
- `500` Internal server error

**cURL**

```bash
curl "http://localhost:5000/api/tasks?status=pending&priority=high&date=2026-02-22"
```

---

### GET /api/tasks/:id

**Description**

Get a single task by ID.

**Path Parameters**

- `id` (integer, required)

**Success Response (200)**

```json
{
	"id": 1,
	"user_id": "default_user",
	"description": "Team meeting at 2pm",
	"status": "pending",
	"priority": "high"
}
```

**Status Codes**

- `200` Success
- `404` Task not found
- `500` Internal server error

**Error Response Example (404)**

```json
{
	"error": "Task not found."
}
```

**cURL**

```bash
curl http://localhost:5000/api/tasks/1
```

---

### POST /api/tasks

**Description**

Create a new task.

**Request Body**

```json
{
	"description": "Buy groceries",
	"priority": "normal",
	"status": "pending",
	"datetime": "2026-02-22T18:00:00",
	"people": ["Mom"],
	"category": "personal"
}
```

**Success Response (201)**

```json
{
	"id": 13,
	"user_id": "default_user",
	"description": "Buy groceries",
	"priority": "normal",
	"status": "pending"
}
```

**Status Codes**

- `201` Created
- `400` Validation error
- `500` Internal server error

**cURL**

```bash
curl -X POST http://localhost:5000/api/tasks \
	-H "Content-Type: application/json" \
	-d '{"description":"Buy groceries","priority":"normal","status":"pending"}'
```

---

### PUT /api/tasks/:id

**Description**

Update task fields provided in the payload.

**Path Parameters**

- `id` (integer, required)

**Request Body**

```json
{
	"description": "Buy groceries and fruits",
	"priority": "high"
}
```

**Success Response (200)**

```json
{
	"id": 13,
	"description": "Buy groceries and fruits",
	"priority": "high",
	"status": "pending"
}
```

**Status Codes**

- `200` Updated
- `400` Validation error
- `404` Task not found
- `500` Internal server error

**cURL**

```bash
curl -X PUT http://localhost:5000/api/tasks/13 \
	-H "Content-Type: application/json" \
	-d '{"description":"Buy groceries and fruits","priority":"high"}'
```

---

### DELETE /api/tasks/:id

**Description**

Delete a task by ID.

**Path Parameters**

- `id` (integer, required)

**Success Response (204)**

No content.

**Status Codes**

- `204` Deleted
- `404` Task not found
- `500` Internal server error

**cURL**

```bash
curl -X DELETE http://localhost:5000/api/tasks/13
```

---

### PATCH /api/tasks/:id/complete

**Description**

Mark task as completed and set completion timestamp.

**Path Parameters**

- `id` (integer, required)

**Success Response (200)**

```json
{
	"id": 13,
	"status": "completed",
	"completed_at": "2026-02-21T12:30:00"
}
```

**Status Codes**

- `200` Updated
- `404` Task not found
- `500` Internal server error

**cURL**

```bash
curl -X PATCH http://localhost:5000/api/tasks/13/complete
```

---

## Insights API

### GET /api/insights

**Description**

Returns AI-generated insight cards for `default_user`.

**Success Response (200)**

```json
[
	{
		"type": "time_pattern",
		"icon": "⏰",
		"message": "You schedule most tasks in the afternoon.",
		"data": {
			"preferred_hour": 14,
			"distribution": {
				"9": 2,
				"14": 5,
				"19": 1
			}
		}
	},
	{
		"type": "completion_rate",
		"icon": "📈",
		"message": "You complete 68.0% of your tasks (17/25).",
		"data": {
			"completed": 17,
			"total": 25,
			"completion_rate": 68.0
		}
	}
]
```

**Status Codes**

- `200` Success
- `500` Internal server error

**cURL**

```bash
curl http://localhost:5000/api/insights
```

---

### GET /api/insights/stats

**Description**

Returns aggregated task statistics.

**Success Response (200)**

```json
{
	"total_tasks": 25,
	"completed_tasks": 17,
	"pending_tasks": 8,
	"completion_rate": 68.0,
	"tasks_this_week": 12,
	"tasks_today": 3
}
```

**Status Codes**

- `200` Success
- `500` Internal server error

**cURL**

```bash
curl http://localhost:5000/api/insights/stats
```

---

## Standard Error Format

Most error responses follow:

```json
{
	"error": "Human-readable error message"
}
```

Common status codes across endpoints:

- `400` Bad request / validation failure
- `404` Resource not found
- `500` Internal server error

