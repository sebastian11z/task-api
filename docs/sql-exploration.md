# Stage 4 · Exploring the tasks table

These statements were run in order in DB Browser for SQLite against the local practice database. For each write, **Write Changes** committed the edit while the API was running.

| SQL | Observed result |
| --- | --- |
| `SELECT * FROM tasks;` | Three seeded tasks, each with `done = 0`. |
| `SELECT * FROM tasks WHERE done = 1;` | Zero rows. |
| `SELECT COUNT(*) FROM tasks;` | One row containing the count `3`. |
| `UPDATE tasks SET done = 1;` | The next `GET /tasks` returned all three with `done: true`. |
| `DELETE FROM tasks WHERE done = 1;` | The next `GET /tasks` returned `[]` without restarting Express. |
