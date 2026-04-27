const {
    client,
    metricsMiddleware,
    todosCreatedTotal,
    todosCompletedTotal,
    todosDeletedTotal,
    todosCurrentGauge,
} = require('../../src/metrics');

// Reset registry between tests to avoid "already registered" errors
afterAll(async () => {
    client.register.clear();
});

describe('Metrics module', () => {
    describe('exports', () => {
        test('exports prom-client instance', () => {
            expect(client).toBeDefined();
            expect(client.register).toBeDefined();
        });

        test('exports metricsMiddleware function', () => {
            expect(typeof metricsMiddleware).toBe('function');
        });

        test('exports business metric counters', () => {
            expect(todosCreatedTotal).toBeDefined();
            expect(todosCompletedTotal).toBeDefined();
            expect(todosDeletedTotal).toBeDefined();
        });

        test('exports todosCurrentGauge', () => {
            expect(todosCurrentGauge).toBeDefined();
        });
    });

    describe('metricsMiddleware', () => {
        test('calls next() for regular requests', () => {
            const req = { path: '/items' };
            const res = { on: jest.fn() };
            const next = jest.fn();

            metricsMiddleware(req, res, next);

            expect(next).toHaveBeenCalledTimes(1);
        });

        test('skips instrumentation for /metrics endpoint', () => {
            const req = { path: '/metrics' };
            const res = { on: jest.fn() };
            const next = jest.fn();

            metricsMiddleware(req, res, next);

            expect(next).toHaveBeenCalledTimes(1);
            expect(res.on).not.toHaveBeenCalled();
        });

        test('registers finish listener on response', () => {
            const req = { path: '/items' };
            const res = { on: jest.fn() };
            const next = jest.fn();

            metricsMiddleware(req, res, next);

            expect(res.on).toHaveBeenCalledWith('finish', expect.any(Function));
        });
    });

    describe('metrics registration', () => {
        test('registers todoapp_http_request_duration_seconds', async () => {
            const metrics = await client.register.getMetricsAsJSON();
            const names = metrics.map(m => m.name);
            expect(names).toContain('todoapp_http_request_duration_seconds');
        });

        test('registers todoapp_http_requests_total', async () => {
            const metrics = await client.register.getMetricsAsJSON();
            const names = metrics.map(m => m.name);
            expect(names).toContain('todoapp_http_requests_total');
        });

        test('registers todoapp_todos_created_total', async () => {
            const metrics = await client.register.getMetricsAsJSON();
            const names = metrics.map(m => m.name);
            expect(names).toContain('todoapp_todos_created_total');
        });

        test('registers todoapp_todos_current', async () => {
            const metrics = await client.register.getMetricsAsJSON();
            const names = metrics.map(m => m.name);
            expect(names).toContain('todoapp_todos_current');
        });
    });

    describe('Prometheus output', () => {
        test('generates valid Prometheus text format', async () => {
            const output = await client.register.metrics();
            expect(typeof output).toBe('string');
            expect(output).toContain('todoapp_');
            expect(output).toContain('# HELP');
            expect(output).toContain('# TYPE');
        });
    });
});
