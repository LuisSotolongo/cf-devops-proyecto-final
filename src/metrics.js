const client = require('prom-client');

// Collect default Node.js metrics (CPU, memory, event loop, GC, etc.)
client.collectDefaultMetrics({
    prefix: 'todoapp_',
});

// ===== HTTP Metrics =====
const httpRequestDuration = new client.Histogram({
    name: 'todoapp_http_request_duration_seconds',
    help: 'Duration of HTTP requests in seconds',
    labelNames: ['method', 'route', 'status_code'],
    buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
});

const httpRequestsTotal = new client.Counter({
    name: 'todoapp_http_requests_total',
    help: 'Total number of HTTP requests',
    labelNames: ['method', 'route', 'status_code'],
});

const httpRequestsInFlight = new client.Gauge({
    name: 'todoapp_http_requests_in_flight',
    help: 'Number of HTTP requests currently being processed',
});

// ===== Business Metrics =====
const todosCreatedTotal = new client.Counter({
    name: 'todoapp_todos_created_total',
    help: 'Total number of todos created',
});

const todosCompletedTotal = new client.Counter({
    name: 'todoapp_todos_completed_total',
    help: 'Total number of todos marked as completed',
});

const todosDeletedTotal = new client.Counter({
    name: 'todoapp_todos_deleted_total',
    help: 'Total number of todos deleted',
});

const todosCurrentGauge = new client.Gauge({
    name: 'todoapp_todos_current',
    help: 'Current number of todos',
    labelNames: ['status'],
});

// ===== HTTP Middleware =====
function metricsMiddleware(req, res, next) {
    // Skip metrics endpoint itself
    if (req.path === '/metrics') return next();

    httpRequestsInFlight.inc();
    const end = httpRequestDuration.startTimer();

    res.on('finish', () => {
        const route = normalizeRoute(req);
        const labels = {
            method: req.method,
            route: route,
            status_code: res.statusCode,
        };
        end(labels);
        httpRequestsTotal.inc(labels);
        httpRequestsInFlight.dec();
    });

    next();
}

function normalizeRoute(req) {
    // Normalize parameterized routes for cleaner labels
    if (req.route && req.route.path) {
        return req.baseUrl + req.route.path;
    }
    // For static files, group them
    const path = req.path;
    if (path.startsWith('/css/') || path.startsWith('/js/')) return '/static';
    if (path === '/') return '/';
    return path;
}

module.exports = {
    client,
    metricsMiddleware,
    todosCreatedTotal,
    todosCompletedTotal,
    todosDeletedTotal,
    todosCurrentGauge,
};
