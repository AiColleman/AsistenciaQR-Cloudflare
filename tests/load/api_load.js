// @ts-nocheck
import http from 'k6/http';
import { check, group, sleep } from 'k6';
import { Trend } from 'k6/metrics';

/**
 * Prueba de carga autenticada contra la API REST de AsistenciaQR (Cloudflare Workers + Hyperdrive + Neon).
 *
 * IMPORTANTE:
 * - Hace 1 solo login en setup() y reutiliza la cookie en todos los usuarios virtuales (VUs)
 *   para no activar el rate-limit anti-fuerza-bruta de /api/v1/auth/login (429).
 * - Los perfiles están dimensionados para NO agotar la capa gratuita de Cloudflare / Neon.
 *
 * Uso (PowerShell):
 *   k6 run -e TEST_EMAIL="correo@colegio.test" -e TEST_PASSWORD="tu_password" tests/load/api_load.js
 *   k6 run -e LOAD_PROFILE=load -e TEST_EMAIL="correo@colegio.test" -e TEST_PASSWORD="tu_password" tests/load/api_load.js
 */
const BASE_URL = (__ENV.BASE_URL || 'https://demo.controldeasistenciampb.art').replace(/\/$/, '');
const SCHOOL_ID = __ENV.SCHOOL_ID || 'd9e88e80-832f-406d-90ec-0340b69b4416';
const SCHOOL_DAY = __ENV.SCHOOL_DAY || '2026-12-14';
const PROFILE = (__ENV.LOAD_PROFILE || 'smoke').toLowerCase();

const dashboardTrend = new Trend('api_dashboard_ms', true);
const gateContextTrend = new Trend('api_gate_context_ms', true);
const studentsTrend = new Trend('api_students_ms', true);

const PROFILES = {
  smoke: {
    stages: [{ duration: '15s', target: 3 }],
  },
  load: {
    stages: [
      { duration: '15s', target: 10 },
      { duration: '30s', target: 20 },
      { duration: '15s', target: 0 },
    ],
  },
  spike: {
    stages: [
      { duration: '10s', target: 5 },
      { duration: '20s', target: 30 },
      { duration: '10s', target: 0 },
    ],
  },
};

export const options = {
  ...(PROFILES[PROFILE] || PROFILES.smoke),
  thresholds: {
    http_req_failed: ['rate<0.02'],
    http_req_duration: ['p(95)<3000'],
    checks: ['rate>0.98'],
  },
};

export function setup() {
  if (__ENV.SESSION_COOKIE) {
    return { cookieHeader: __ENV.SESSION_COOKIE };
  }

  const email = __ENV.TEST_EMAIL;
  const password = __ENV.TEST_PASSWORD;
  if (!email || !password) {
    throw new Error(
      'Debes pasar -e TEST_EMAIL="..." -e TEST_PASSWORD="..." (o -e SESSION_COOKIE="...") al ejecutar k6.'
    );
  }

  const res = http.post(
    `${BASE_URL}/api/v1/auth/login`,
    JSON.stringify({ email, password }),
    {
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Origin: BASE_URL,
      },
    }
  );

  const ok = check(res, {
    'setup login responde 200 OK': (r) => r.status === 200,
  });
  if (!ok) {
    throw new Error(`Login falló en setup() con HTTP ${res.status}: ${res.body}`);
  }

  const cookieParts = [];
  for (const [name, entries] of Object.entries(res.cookies || {})) {
    if (entries && entries.length > 0) {
      cookieParts.push(`${name}=${entries[0].value}`);
    }
  }
  if (cookieParts.length === 0) {
    throw new Error('El login respondió 200 pero no devolvió cookie de sesión.');
  }

  return { cookieHeader: cookieParts.join('; ') };
}

export default function (data) {
  const params = {
    headers: {
      Accept: 'application/json',
      Cookie: data.cookieHeader,
    },
  };

  group('Sesión y Workspace', () => {
    const me = http.get(`${BASE_URL}/api/v1/me`, params);
    check(me, { 'GET /api/v1/me → 200': (r) => r.status === 200 });

    const ws = http.get(`${BASE_URL}/api/v1/workspace`, params);
    check(ws, { 'GET /api/v1/workspace → 200': (r) => r.status === 200 });
  });

  group('Inicio y Control de Puerta', () => {
    const dash = http.get(
      `${BASE_URL}/api/v1/supervision/dashboard?schoolId=${SCHOOL_ID}&channel=GATE&view=day&schoolDay=${SCHOOL_DAY}`,
      params
    );
    dashboardTrend.add(dash.timings.duration);
    check(dash, { 'GET /api/v1/supervision/dashboard → 200': (r) => r.status === 200 });

    const gate = http.get(`${BASE_URL}/api/v1/gate/context?schoolId=${SCHOOL_ID}`, params);
    gateContextTrend.add(gate.timings.duration);
    check(gate, { 'GET /api/v1/gate/context → 200': (r) => r.status === 200 });
  });

  group('Estudiantes y Series', () => {
    const students = http.get(`${BASE_URL}/api/v1/students?schoolId=${SCHOOL_ID}&limit=10`, params);
    studentsTrend.add(students.timings.duration);
    check(students, { 'GET /api/v1/students → 200': (r) => r.status === 200 });

    const series = http.get(
      `${BASE_URL}/api/v1/supervision/gate-series?schoolId=${SCHOOL_ID}&from=2026-12-01&to=${SCHOOL_DAY}`,
      params
    );
    check(series, { 'GET /api/v1/supervision/gate-series → 200': (r) => r.status === 200 });
  });

  sleep(1);
}
