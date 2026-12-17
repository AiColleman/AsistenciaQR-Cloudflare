# Pruebas de Carga con k6 — Guía paso a paso (AsistenciaQR)

Esta carpeta contiene scripts listos para medir rendimiento, concurrencia y estabilidad de **AsistenciaQR** sobre **Cloudflare Workers + Hyperdrive + Neon PostgreSQL**.

---

## 1. Instalar k6 en Windows (una sola vez)

Abre PowerShell y ejecuta:

```powershell
winget install k6 --source winget
```

Cierra y vuelve a abrir PowerShell, luego verifica que quedó instalado:

```powershell
k6 version
```

---

## 2. Prueba 1 — Carga pública sobre Cloudflare Edge / CDN (sin login)

Mide la respuesta del borde de Cloudflare (`/`, `/login`, `/api-docs` y `/api-docs/openapi.json`):

```powershell
# Prueba corta de humo (5 usuarios virtuales por 15 s)
k6 run tests/load/public_edge_load.js

# Prueba de carga media (hasta 25 usuarios virtuales durante 1 minuto)
k6 run -e LOAD_PROFILE=load tests/load/public_edge_load.js
```

---

## 3. Prueba 2 — Carga autenticada sobre API + Hyperdrive + Neon

> **Nota importante:** el script inicia sesión **una sola vez** en `setup()` y reutiliza la cookie en todos los usuarios virtuales para no disparar el bloqueo anti-fuerza-bruta (`429`) de `/api/v1/auth/login`.
> Usa una cuenta de prueba del colegio demo (por ejemplo un operador o administrador).

```powershell
# 1) Smoke test (3 usuarios virtuales × 15 s) — ideal para comprobar primero que todo da 200 OK
k6 run -e TEST_EMAIL="tu_correo_prueba@ejemplo.com" -e TEST_PASSWORD="tu_password" tests/load/api_load.js

# 2) Load test (escala de 10 a 20 usuarios virtuales durante 1 minuto)
k6 run -e LOAD_PROFILE=load -e TEST_EMAIL="tu_correo_prueba@ejemplo.com" -e TEST_PASSWORD="tu_password" tests/load/api_load.js

# 3) Spike test (pico corto de 30 usuarios virtuales durante 40 s)
k6 run -e LOAD_PROFILE=spike -e TEST_EMAIL="tu_correo_prueba@ejemplo.com" -e TEST_PASSWORD="tu_password" tests/load/api_load.js
```

*(Si deseas probar contra tu servidor local en vez de Cloudflare, añade `-e BASE_URL=http://localhost:3000`).*

---

## 4. Qué métricas capturar para el informe de QA

Al terminar cada ejecución, k6 imprime una tabla en consola. Toma captura enfocándote en:

- **`checks`:** debe estar en **`100.00%`** (todos los endpoints devolvieron `200 OK`).
- **`http_req_failed`:** debe ser **`0.00%`** (o menor al `2%`).
- **`http_req_duration` (`avg` y `p(95)`):** tiempo promedio y percentil 95 de respuesta.
- **`http_reqs`:** total de peticiones procesadas y peticiones por segundo (`req/s`).
- **`api_dashboard_ms`, `api_gate_context_ms`, `api_students_ms`:** latencia individual de los endpoints principales.

> **Cuidado con la capa gratuita:** no lances pruebas con más de 30–40 VUs ni por varios minutos continuos contra `demo.controldeasistenciampb.art` para no agotar la cuota diaria gratuita de Cloudflare Workers (100,000 req/día) ni las horas de cómputo de Neon.
