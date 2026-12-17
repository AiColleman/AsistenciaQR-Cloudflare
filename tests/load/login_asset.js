import http from 'k6/http';
import { check, sleep } from 'k6';

// Comprobación corta del JavaScript público. Sin envíos de formularios.
const base = (__ENV.BASE_URL || 'https://demo.controldeasistenciampb.art').replace(/\/$/, '');
export const options = {
  vus: 1,
  iterations: 5,
  thresholds: {
    checks: ['rate==1'],
    http_req_failed: ['rate==0'],
  },
};

export default function () {
  const response = http.get(base + '/login/login.js', {
    redirects: 0,
    timeout: '10s',
    tags: { name: 'GET /login/login.js' },
  });
  check(response, {
    'HTTP 200': r => r.status === 200,
    'Tipo JavaScript': r => /javascript|ecmascript/i.test(r.headers['Content-Type'] || ''),
    'Incluye el control de visibilidad': r => (r.body || '').includes('password-toggle'),
  });
  sleep(1);
}
