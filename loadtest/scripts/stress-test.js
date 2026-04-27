import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';
import { randomString } from 'https://jslib.k6.io/k6-utils/1.4.0/index.js';
import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.1.0/index.js';

const errorRate = new Rate('errors');
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export const options = {
    stages: [
        { duration: '30s', target: 50 },    // ramp to 50
        { duration: '1m', target: 50 },     // hold
        { duration: '30s', target: 100 },   // ramp to 100
        { duration: '1m', target: 100 },    // hold
        { duration: '30s', target: 200 },   // ramp to 200
        { duration: '1m', target: 200 },    // hold at peak
        { duration: '1m', target: 0 },      // ramp down
    ],
    thresholds: {
        http_req_duration: ['p(95)<1000', 'p(99)<2000'],
        http_req_failed: ['rate<0.10'],
        errors: ['rate<0.10'],
    },
};

export default function () {
    const headers = { 'Content-Type': 'application/json' };

    // Create
    const name = `Stress ${randomString(6)}`;
    let res = http.post(`${BASE_URL}/items`, JSON.stringify({ name }), { headers });
    let ok = check(res, { 'create ok': (r) => r.status === 200 });
    errorRate.add(!ok);
    const id = ok ? res.json('id') : null;

    sleep(0.1);

    // List
    res = http.get(`${BASE_URL}/items`);
    ok = check(res, { 'list ok': (r) => r.status === 200 });
    errorRate.add(!ok);

    sleep(0.1);

    // Update
    if (id) {
        res = http.put(`${BASE_URL}/items/${id}`,
            JSON.stringify({ name: `Done ${randomString(4)}`, completed: true }), { headers });
        check(res, { 'update ok': (r) => r.status === 200 });
    }

    sleep(0.1);

    // Delete
    if (id) {
        res = http.del(`${BASE_URL}/items/${id}`);
        check(res, { 'delete ok': (r) => r.status === 200 });
    }

    sleep(Math.random() * 0.3);
}

export function handleSummary(data) {
    return {
        '/results/stress-report.html': htmlReport(data, { title: 'Todo App — Stress Test Report' }),
        '/results/stress-summary.json': JSON.stringify(data, null, 2),
        stdout: textSummary(data, { indent: '  ', enableColors: true }),
    };
}
