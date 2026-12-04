const db = require('./db');
const express = require('express');
const app = express();
const port = 3000;
app.use(express.json());

const swaggerUi = require('swagger-ui-express');
const openApiDocumentation = require('./openapi.json');

app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiDocumentation));

app.get('/', (req, res) => {
    res.status(200).json({ "name": "Task API", "version": "1.0", "endpoints": ["/tasks"] });
});

app.get('/health', (req,res) => {
    res.status(200).json({ "status": "ok" });
});

const selectTask = db.prepare('SELECT * FROM tasks WHERE id = ?');
const selectAll = db.prepare('SELECT * FROM tasks ORDER BY id');

function asTask(row) {
    return { ...row, done: Boolean(row.done) };
}

app.get('/tasks', (req, res) => {
    res.json(selectAll.all().map(asTask));
});

app.get('/tasks/:id', (req, res) => {
    const task = selectTask.get(parseInt(req.params.id));
    if (!task) return res.status(404).json({ error: 'Task not found' });
    res.json(asTask(task));
});

const insertTask = db.prepare('INSERT INTO tasks (title, done) VALUES (?, 0)');

function validTitle(body) {
    return typeof body?.title === 'string' && body.title.trim().length > 0;
}

app.post('/tasks', (req, res) => {
    if (!validTitle(req.body)) return res.status(400).json({ error: 'Title is required' });
    const { lastInsertRowid } = insertTask.run(req.body.title);
    res.status(201).json(asTask(selectTask.get(lastInsertRowid)));
});

const updateTask = db.prepare('UPDATE tasks SET title = ?, description = ?, done = ? WHERE id = ?');
const deleteTask = db.prepare('DELETE FROM tasks WHERE id = ?');

app.put('/tasks/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const task = selectTask.get(id);
    if (!task) return res.status(404).json({ error: 'Task not found' });
    const body = req.body;
    if (!validTitle(body)) return res.status(400).json({ error: 'Title is required' });
    if (body.done !== undefined && typeof body.done !== 'boolean')
        return res.status(400).json({ error: 'done must be a boolean' });
    if (body.description !== undefined && typeof body.description !== 'string')
        return res.status(400).json({ error: 'description must be a string' });

    updateTask.run(body.title, body.description || task.description, Number(body.done ?? task.done), id);
    res.json(asTask(selectTask.get(id)));
});

app.delete('/tasks/:id', (req, res) => {
    if (!deleteTask.run(parseInt(req.params.id)).changes)
        return res.status(404).json({ error: 'Task not found' });
    res.status(204).end();
});

app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON' });
    next(err);
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});