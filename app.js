const db = require('./db');
const express = require('express');
const app = express();
const port = 3000;
app.use(express.json());

const swaggerUi = require('swagger-ui-express');
const openApiDocumentation = require('./openapi.json');

app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiDocumentation));

const list = [
    {id: 1, title: "Task 1", description: "Go to the gym", done: false},
    {id: 2, title: "Task 2", description: "Do the Laundry", done: false},
    {id: 3, title: "Task 3", description: "Finish Dawnbringer", done: false}
];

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

app.put('/tasks/:id', (req, res) => {
    const taskId = parseInt(req.params.id);
    const task = list.find(t=> t.id === taskId);

    if(!task) {
        res.status(404).json({ "error": `Task ${taskId} not found` });
        return;
    }
    if (!req.body.title){
        res.status(400).json({ "error": "Title is required" });
        return;
    }
    
    task.title = req.body.title || task.title;
    task.description = req.body.description || task.description;
    task.done = req.body.done !== undefined ? req.body.done : task.done;
    res.status(200).json(task);
});

app.delete('/tasks/:id', (req, res) => {
    const taskId = parseInt(req.params.id);
    const index = list.findIndex(t => t.id === taskId);

    if (index === -1) {
        res.status(404).json({ "error": `Task ${taskId} not found` });
        return;
    }   

    list.splice(index, 1);
    res.status(204).send();
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});