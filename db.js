const path = require('node:path');
const Database = require('better-sqlite3');

const db = new Database(path.join(__dirname, 'tasks.db'));
db.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        done INTEGER NOT NULL DEFAULT 0 CHECK (done IN (0, 1))
    )
`);

const seed = db.transaction(() => {
    if (db.prepare('SELECT COUNT(*) AS count FROM tasks').get().count > 0) return;
    const insert = db.prepare('INSERT INTO tasks (title, description) VALUES (?, ?)');
    insert.run('Task 1', 'Go to the gym');
    insert.run('Task 2', 'Do the Laundry');
    insert.run('Task 3', 'Finish Dawnbringer');
});
seed.immediate();

module.exports = db;
