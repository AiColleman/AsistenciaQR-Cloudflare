// @ts-nocheck
import http from 'k6/http';
import { check, sleep } from 'k6';

/**
 * Prueba de carga pública (CDN / Edge de Cloudflare) — NO requiere credenciales.
 * Uso:
 *   k6 run tests/load/public_edge_load.js
 *   k6 run -e BASE_URL=https://demo.controldeasistenciampb.art -e LOAD_PROFILE=load tests/load/public_edge_load.js
 */
const BASE_URL = (__ENV.BASE_URL || 'https://demo.controldeasistenciampb.art').replace(/\/$/, '');
const PROFILE = (__ENV.LOAD_PROFILE || 'smoke').toLowerCase();

const PROFILES = {
  smoke: {
    stages: [{ duration: '15s', target: 5 }],
  },
  load: {
    stages: [
      { duration: '15s', target: 15 },
      { duration: '30s', target: 25 },
      { duration: '15s', target: 0 },
    ],
  },
  spike: {
    stages: [
      { duration: '10s', target: 10 },
      { duration: '20s', target: 40 },
      { duration: '10s', target: 0 },
    ],
  },
};

export const options = {
  ...(PROFILES[PROFILE] || PROFILES.smoke),
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<1500'],
    checks: ['rate>0.99'],
  },
};

export default function () {
  const landing = http.get(`${BASE_URL}/`);
  check(landing, {
    'Landing responde 200 OK': (r) => r.status === 200,
  });

  const loginPage = http.get(`${BASE_URL}/login`);
  check(loginPage, {
    'Login responde 200 OK': (r) => r.status === 200,
  });

  const swaggerHtml = http.get(`${BASE_URL}/api-docs`);
  check(swaggerHtml, {
    'Swagger UI responde 200 OK': (r) => r.status === 200,
  });

  const swaggerJson = http.get(`${BASE_URL}/api-docs/openapi.json`);
  check(swaggerJson, {
    'OpenAPI JSON responde 200 OK': (r) => r.status === 200 && r.body.includes('"openapi"'),
  });

  sleep(1);
}
