# Task API

This project is a small Express.js backend for managing a simple task list. It exposes REST endpoints for creating, reading, updating, and deleting tasks, and it also includes Swagger documentation at `/docs`.

## Run with Docker Compose

With Docker Desktop running, copy `.env.example` to `.env`, then run `docker compose up --build` from this folder. See the A3 section below for configuration and shutdown details.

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

## Example request

```bash
curl -i http://localhost:3000/health
```

Example output:

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 18
ETag: W/"12-7F4p2xVQm2NQw2dF5i8c6A"
Date: Tue, 08 Sep 2026 00:00:00 GMT
Connection: keep-alive

{"status":"ok"}
```

## Swagger screenshot

![Swagger UI](./swagger.png)

## A3: PostgreSQL and Docker Compose

This section replaces the earlier SQLite run instructions. The API and PostgreSQL run as separate services. `repository.js` contains the parameterized database queries; the HTTP routes keep the same JSON task shape.
### Run the stack
Install and start Docker Desktop. From this folder, copy `.env.example` to `.env` with `Copy-Item .env.example .env` in PowerShell (or `cp .env.example .env` in a Unix shell).
The example values are for local development only. If you change the user, password or database name, update `DATABASE_URL` to match; URL-encode special characters in passwords. Never commit `.env`.
Run `docker compose up --build`. Open http://localhost:3000/tasks and http://localhost:3000/docs. The database health check gates app startup. A new database gets a table and three example tasks once.
Stop with `docker compose down`. The named `pgdata` volume survives; restarting with `docker compose up` keeps the rows. `down -v` removes the volume and its data.

### endpoints
| Method | Path | Result |
| --- | --- | --- |
| GET | /tasks | List tasks (200) |
| GET | /tasks/:id | One task (200); missing ID (404) |
| POST | /tasks | Create a task (201); invalid title (400) |
| PUT | `/tasks/:id` | Update required title and optional description/done (200); invalid body (400); missing ID (404) |
| DELETE | /tasks/:id | Delete (204); missing ID (404) |
| GET | /health | App status (200) |
| GET | /docs | Swagger UI |

### Check data
Run `curl.exe -i http://localhost:3000/tasks` on Windows (or `curl -i` elsewhere). To view rows directly with the example credentials, run:
`docker compose exec db psql -U taskuser -d tasks -c "SELECT * FROM tasks ORDER BY id;"`

### Verification

On 28 December 2026, a merge test on port 3001 returned `HTTP/1.1 200 OK` for `curl.exe -i http://localhost:3001/tasks` with this JSON body:

```json
[{"id":1,"title":"Task 1: Go to the gym","description":"","done":false},{"id":2,"title":"Task 2: Do the Laundry","description":"","done":false},{"id":3,"title":"Task 3: Finish Dawnbreaker","description":"","done":false}]
```

A test task was created as ID 4 and updated to `done: true`. It was still present after `docker compose down` and `docker compose up -d`. Deleting it returned 204, and a subsequent GET returned 404. The database screenshot below was taken after the restart and before the test task was deleted.

![PostgreSQL rows after restart](postgres-rows.png)