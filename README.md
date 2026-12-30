# Task API · Login and protected routes

This Express app adds email/password accounts and authenticated profiles to the FlyRank task API. Supabase Auth manages credentials and sessions. PostgreSQL stores the original task list. This branch is the AI-generated reference implementation for the A4 exercise.

## Run the auth API

1. Clone this branch with `git clone --branch a4/auth-ai-reference https://github.com/sebastian11z/task-api.git` and enter `task-api`.
2. Start Docker Desktop. Copy `.env.example` to `.env`. In PowerShell, use `Copy-Item .env.example .env`.
3. Set `SUPABASE_URL` to your practice project's URL and `SUPABASE_KEY` to its **publishable** or legacy **anon** key. The example includes the PostgreSQL settings and port for Compose. For a local Supabase CLI project on Docker Desktop, use `http://host.docker.internal:54321` as the URL and the public key from `supabase status`.
4. Enable email/password sign-in. To test immediate login after signup, turn off **Confirm email** in your dedicated practice project. If confirmation is enabled, confirm the address before logging in.
5. Run the stack with one command.

```sh
docker compose up --build
```

Open [Swagger UI](http://localhost:3000/docs/). The public task routes from A3 continue to use their existing PostgreSQL table.

## Auth endpoints

| Method | Path | Bearer token | Success | Common errors |
| --- | --- | --- | --- | --- |
| POST | `/auth/signup` | No | 201 · Supabase user | 400 for missing fields or rejected signup |
| POST | `/auth/login` | No | 200 · `access_token` and `refresh_token` | 400 for missing fields, 401 for rejected credentials |
| GET | `/public/info` | No | 200 · public welcome message | |
| GET | `/protected/profile` | Yes | 200 · ID, email and account creation time | 401 for a missing, malformed, expired or invalid token |
| GET | `/protected/dashboard` | Yes | 200 · user ID and welcome message | 401 for an unusable token |
| POST | `/auth/logout` | Yes | 204 · empty body | 401 for an unusable token |

Signup and login accept a JSON object with string fields `email` and `password`. For protected requests, send `Authorization: Bearer <access_token>`. All three routes share middleware that calls Supabase `getUser(token)` before a handler can read the user's identity. Logout ends the caller's session and revokes its refresh token. An issued access JWT can remain valid until expiry. [Supabase sign-out behavior](https://supabase.com/docs/guides/auth/signout)

## Reproduce the checks

**Swagger.** Expand signup, select **Try it out**, and enter a fresh practice email and password. Execute signup, then login with the same credentials. Copy the access token into **Authorize** without the `Bearer` prefix. Execute the profile request and check that the returned ID matches signup. Replace the token with an altered copy to see a 401. Restore the original token and execute logout to see a 204.

![Swagger UI showing the public operations and the three protected operations with bearer locks](docs/auth-swagger.png)

![Verified profile response showing HTTP 200 and the three profile fields for a disposable test account](docs/auth-profile.png)

**Command line.** With the stack running, use Node.js 22+ and curl to run `npm run check:auth` from the repo. It creates a disposable account in the configured practice project. It uses `curl -i` to check status codes, response fields, malformed headers, a changed JWT signature, and logout. It prints only paths and status codes. Set `API_BASE_URL` if you changed the local port. Run `npm ci` followed by `npm test` for the offline middleware tests.

Both flows were exercised against local Supabase Auth with email confirmation disabled. Each returned 201 for signup, 200 for login and verified profile, 401 for the altered token, and 204 for logout.

## Original task API

The A3 Express routes create, read, update and delete tasks. The sections below document their existing behavior.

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