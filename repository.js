const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
async function init() {
    const client = await pool.connect();
    try { await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(174109)'); const existing = await client.query("SELECT to_regclass('public.tasks') AS name"); await client.query('CREATE TABLE IF NOT EXISTS tasks (id SERIAL PRIMARY KEY, title TEXT NOT NULL, done BOOLEAN NOT NULL DEFAULT FALSE)'); await client.query("ALTER TABLE tasks ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT ''"); if (!existing.rows[0].name) await client.query("INSERT INTO tasks (title, done) VALUES ('Task 1: Go to the gym', false), ('Task 2: Do the Laundry', false), ('Task 3: Finish Dawnbreaker', false)"); await client.query('COMMIT'); } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }

}
const all = async () => (await pool.query('SELECT id, title, description, done FROM tasks ORDER BY id')).rows;
const get = async (id) => (await pool.query('SELECT id, title, description, done FROM tasks WHERE id = $1', [id])).rows[0];
const create = async (title) => (await pool.query('INSERT INTO tasks (title) VALUES ($1) RETURNING id, title, description, done', [title])).rows[0];
const update = async (id, title, description, done) => (await pool.query('UPDATE tasks SET title = COALESCE($2, title), done = COALESCE($3, done), description = COALESCE($4, description) WHERE id = $1 RETURNING id, title, description, done', [id, title ?? null, done ?? null, description ?? null])).rows[0];
const remove = async (id) => (await pool.query('DELETE FROM tasks WHERE id = $1 RETURNING id', [id])).rowCount > 0;
module.exports = { init, all, get, create, update, remove, close: () => pool.end() };