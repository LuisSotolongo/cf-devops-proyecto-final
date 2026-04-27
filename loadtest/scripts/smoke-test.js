import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';
import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.1.0/index.js';

const errorRate = new Rate('errors');
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export const options = {
    vus: 5,
    duration: '30s',
    thresholds: {
        http_req_duration: ['p(95)<300'],
        http_req_failed: ['rate<0.01'],
        errors: ['rate<0.01'],
    },
};

export default function () {
    // List
    let res = http.get(`${BASE_URL}/items`);
    let ok = check(res, { 'list 200': (r) => r.status === 200 });
    errorRate.add(!ok);

    // Create
    const name = `Smoke test ${Date.now()}-${__VU}`;
    res = http.post(`${BASE_URL}/items`, JSON.stringify({ name }), {
        headers: { 'Content-Type': 'application/json' },
    });
    ok = check(res, { 'create 200': (r) => r.status === 200 });
    errorRate.add(!ok);
    const id = res.json('id');

    // Complete
    if (id) {
        res = http.put(`${BASE_URL}/items/${id}`, JSON.stringify({ name, completed: true }), {
            headers: { 'Content-Type': 'application/json' },
        });
        check(res, { 'update 200': (r) => r.status === 200 });
    }

    // Delete
    if (id) {
        res = http.del(`${BASE_URL}/items/${id}`);
        check(res, { 'delete 200': (r) => r.status === 200 });
    }

    // Health
    res = http.get(`${BASE_URL}/health`);
    check(res, { 'health 200': (r) => r.status === 200 });

    sleep(0.5);
}

export function handleSummary(data) {
    return {
        '/results/smoke-report.html': htmlReport(data, { title: 'Todo App — Smoke Test' }),
        stdout: textSummary(data, { indent: '  ', enableColors: true }),
    };
}
