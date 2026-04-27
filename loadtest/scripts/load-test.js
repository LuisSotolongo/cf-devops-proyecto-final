import http from 'k6/http';
import { check, group, sleep } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';
import { randomString } from 'https://jslib.k6.io/k6-utils/1.4.0/index.js';
import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.1.0/index.js';

// ===== Custom Metrics =====
const todosCreated = new Counter('todos_created');
const todosCompleted = new Counter('todos_completed');
const todosDeleted = new Counter('todos_deleted');
const errorRate = new Rate('errors');
const listDuration = new Trend('list_items_duration', true);
const createDuration = new Trend('create_item_duration', true);
const updateDuration = new Trend('update_item_duration', true);
const deleteDuration = new Trend('delete_item_duration', true);

// ===== Configuration =====
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export const options = {
    scenarios: {
        // Scenario 1: Smoke test — verify the app works
        smoke: {
            executor: 'constant-vus',
            vus: 2,
            duration: '30s',
            startTime: '0s',
            tags: { scenario: 'smoke' },
        },
        // Scenario 2: Ramp-up load test
        load: {
            executor: 'ramping-vus',
            startVUs: 0,
            stages: [
                { duration: '30s', target: 20 },   // ramp up
                { duration: '1m', target: 20 },    // hold
                { duration: '30s', target: 50 },   // push higher
                { duration: '1m', target: 50 },    // hold peak
                { duration: '30s', target: 0 },    // ramp down
            ],
            startTime: '30s',
            tags: { scenario: 'load' },
        },
        // Scenario 3: Spike test
        spike: {
            executor: 'ramping-vus',
            startVUs: 0,
            stages: [
                { duration: '10s', target: 100 },  // sudden spike
                { duration: '30s', target: 100 },  // hold spike
                { duration: '10s', target: 0 },    // drop
            ],
            startTime: '3m30s',
            tags: { scenario: 'spike' },
        },
    },
    thresholds: {
        http_req_duration: ['p(95)<500', 'p(99)<1000'],     // 95% under 500ms, 99% under 1s
        http_req_failed: ['rate<0.05'],                      // less than 5% errors
        errors: ['rate<0.05'],
        list_items_duration: ['p(95)<300'],
        create_item_duration: ['p(95)<500'],
        update_item_duration: ['p(95)<500'],
        delete_item_duration: ['p(95)<500'],
    },
};

// ===== Helper Functions =====
function getHeaders() {
    return { 'Content-Type': 'application/json' };
}

function randomTaskName() {
    const prefixes = [
        'Revisar', 'Completar', 'Enviar', 'Preparar', 'Actualizar',
        'Configurar', 'Desplegar', 'Testear', 'Documentar', 'Refactorizar',
        'Optimizar', 'Implementar', 'Diseñar', 'Analizar', 'Investigar',
    ];
    const suffixes = [
        'el reporte', 'la base de datos', 'el pipeline CI/CD', 'los tests',
        'la documentación', 'el dashboard', 'el microservicio', 'la API REST',
        'el frontend', 'el Dockerfile', 'el monitoreo', 'las alertas',
        'la infraestructura', 'el backup', 'la migración',
    ];
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const suffix = suffixes[Math.floor(Math.random() * suffixes.length)];
    return `${prefix} ${suffix} - ${randomString(4)}`;
}

// ===== Main Test Flow =====
export default function () {
    let createdIds = [];

    // --- List items ---
    group('GET /items — Listar tareas', () => {
        const res = http.get(`${BASE_URL}/items`);
        const success = check(res, {
            'list: status 200': (r) => r.status === 200,
            'list: returns array': (r) => Array.isArray(r.json()),
        });
        errorRate.add(!success);
        listDuration.add(res.timings.duration);
    });

    sleep(0.3);

    // --- Create items ---
    group('POST /items — Crear tareas', () => {
        for (let i = 0; i < 3; i++) {
            const payload = JSON.stringify({ name: randomTaskName() });
            const res = http.post(`${BASE_URL}/items`, payload, { headers: getHeaders() });
            const success = check(res, {
                'create: status 200': (r) => r.status === 200,
                'create: has id': (r) => r.json('id') !== undefined,
                'create: has name': (r) => r.json('name') !== undefined,
                'create: not completed': (r) => r.json('completed') === false,
            });
            errorRate.add(!success);
            createDuration.add(res.timings.duration);

            if (success) {
                todosCreated.add(1);
                createdIds.push(res.json('id'));
            }
            sleep(0.1);
        }
    });

    sleep(0.3);

    // --- List again to verify ---
    group('GET /items — Verificar creación', () => {
        const res = http.get(`${BASE_URL}/items`);
        check(res, {
            'verify: status 200': (r) => r.status === 200,
            'verify: items exist': (r) => r.json().length > 0,
        });
        listDuration.add(res.timings.duration);
    });

    sleep(0.2);

    // --- Complete some items ---
    group('PUT /items/:id — Completar tareas', () => {
        const toComplete = createdIds.slice(0, 2); // complete 2 of 3
        for (const id of toComplete) {
            const payload = JSON.stringify({
                name: randomTaskName(),
                completed: true,
            });
            const res = http.put(`${BASE_URL}/items/${id}`, payload, { headers: getHeaders() });
            const success = check(res, {
                'complete: status 200': (r) => r.status === 200,
                'complete: is completed': (r) => r.json('completed') === true,
            });
            errorRate.add(!success);
            updateDuration.add(res.timings.duration);

            if (success) {
                todosCompleted.add(1);
            }
            sleep(0.1);
        }
    });

    sleep(0.3);

    // --- Uncomplete an item ---
    group('PUT /items/:id — Desmarcar tarea', () => {
        if (createdIds.length > 0) {
            const id = createdIds[0];
            const payload = JSON.stringify({
                name: randomTaskName(),
                completed: false,
            });
            const res = http.put(`${BASE_URL}/items/${id}`, payload, { headers: getHeaders() });
            check(res, {
                'uncomplete: status 200': (r) => r.status === 200,
                'uncomplete: not completed': (r) => r.json('completed') === false,
            });
            updateDuration.add(res.timings.duration);
        }
    });

    sleep(0.2);

    // --- Delete items ---
    group('DELETE /items/:id — Eliminar tareas', () => {
        for (const id of createdIds) {
            const res = http.del(`${BASE_URL}/items/${id}`);
            const success = check(res, {
                'delete: status 200': (r) => r.status === 200,
            });
            errorRate.add(!success);
            deleteDuration.add(res.timings.duration);

            if (success) {
                todosDeleted.add(1);
            }
            sleep(0.1);
        }
    });

    sleep(0.5);

    // --- Health check ---
    group('GET /health — Health check', () => {
        const res = http.get(`${BASE_URL}/health`);
        check(res, {
            'health: status 200': (r) => r.status === 200,
            'health: status ok': (r) => r.json('status') === 'ok',
        });
    });

    sleep(Math.random() * 1 + 0.5);
}

// ===== Report Generation =====
export function handleSummary(data) {
    const now = new Date();
    const timestamp = now.toISOString().replace(/[:.]/g, '-').slice(0, 19);

    return {
        '/results/report.html': htmlReport(data, { title: 'Todo App — Load Test Report' }),
        '/results/summary.json': JSON.stringify(data, null, 2),
        stdout: textSummary(data, { indent: '  ', enableColors: true }),
    };
}
