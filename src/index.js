const express = require('express');
const app = express();
const db = require('./persistence');
const { client, metricsMiddleware, todosCurrentGauge } = require('./metrics');
const getItems = require('./routes/getItems');
const addItem = require('./routes/addItem');
const updateItem = require('./routes/updateItem');
const deleteItem = require('./routes/deleteItem');

app.use(express.json());

// Metrics middleware — must be before routes
app.use(metricsMiddleware);

app.use(express.static(__dirname + '/static'));

// Health check endpoint
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Prometheus metrics endpoint
app.get('/metrics', async (req, res) => {
    try {
        // Update current todos gauge before scraping
        const items = await db.getItems();
        const completed = items.filter(i => i.completed).length;
        const pending = items.length - completed;
        todosCurrentGauge.set({ status: 'completed' }, completed);
        todosCurrentGauge.set({ status: 'pending' }, pending);
        todosCurrentGauge.set({ status: 'total' }, items.length);

        res.set('Content-Type', client.register.contentType);
        res.end(await client.register.metrics());
    } catch (err) {
        res.status(500).end(err.message);
    }
});

// API routes
app.get('/items', getItems);
app.post('/items', addItem);
app.put('/items/:id', updateItem);
app.delete('/items/:id', deleteItem);

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ error: 'Internal server error' });
});

db.init().then(() => {
    app.listen(3000, () => console.log('Listening on port 3000'));
}).catch((err) => {
    console.error(err);
    process.exit(1);
});

const gracefulShutdown = () => {
    db.teardown()
        .catch(() => {})
        .then(() => process.exit());
};

process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);
process.on('SIGUSR2', gracefulShutdown); // Sent by nodemon
