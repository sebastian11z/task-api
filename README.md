# Task API

This project is a small Express.js backend for managing a simple task list. It exposes REST endpoints for creating, reading, updating, and deleting tasks, and it also includes Swagger documentation at `/docs`.

## Install and run

From the project directory, use Node.js 24 LTS and this single command to install dependencies and start the server:

```bash
npm ci && node app.js
```

Once running, the API is available at http://localhost:3000 and the Swagger UI is available at http://localhost:3000/docs.

## API endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/` | Returns API name, version, and available endpoints |
| GET | `/health` | Health check endpoint |
| GET | `/tasks` | Gets all tasks |
| GET | `/tasks/:id` | Gets one task by ID |
| POST | `/tasks` | Creates a new task |
| PUT | `/tasks/:id` | Updates an existing task |
| DELETE | `/tasks/:id` | Deletes a task by ID |

## SQLite storage

SQLite keeps tasks in a single file and requires no database service or credentials. On startup, Express opens `tasks.db` beside `app.js`, creates the table if needed, and seeds three examples only when it is empty. The seed runs inside one transaction so an interrupted startup cannot leave half the examples. Git ignores the database so each clone starts fresh.

The table stores the original API's `description` alongside `id`, `title` and `done`. SQLite assigns IDs and stores completion as 0 or 1. The API returns a JSON boolean.

## Verify persistence

On a fresh clone, run the server command above. In another terminal, create a task:

```bash
curl -i -H 'Content-Type: application/json' -d '{"title":"Review notes"}' http://localhost:3000/tasks
```

Expect **201** and ID 4 on a fresh database. Stop the server with Ctrl+C, start it again with `node app.js`, then run:

```bash
curl -i http://localhost:3000/tasks/4
curl -i -X PUT -H 'Content-Type: application/json' -d '{"title":"Review notes","done":true}' http://localhost:3000/tasks/4
curl -i -X DELETE http://localhost:3000/tasks/4
curl -i http://localhost:3000/tasks/4
```

The first GET returns the saved task (**200**). PUT returns the completed task (**200**), DELETE returns **204** with an empty body, and the final GET returns **404**. A missing or blank title on create or update returns **400**.

## Inspect the database

Open `tasks.db` in DB Browser for SQLite, select **Browse Data**, and choose **tasks**. In **Execute SQL**, `SELECT COUNT(*) FROM tasks;` returned **3** on the seeded database. [Stage 4 queries and observed results](docs/sql-exploration.md)

![DB Browser for SQLite showing the three original task rows](docs/tasks-db-browser.png)

## Swagger screenshot
<img width="1469" height="783" alt="swagger" src="https://github.com/user-attachments/assets/82124596-bb24-450c-b42f-8d9ab62015e9" />

