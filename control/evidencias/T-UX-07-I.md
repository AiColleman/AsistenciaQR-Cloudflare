# Evidencia — T-UX-07-I · Importación y revisión por fila (ST-07)

**Estado:** DONE. Integración real del diseño aprobado ([ST-07 revisión 01](../../design/ST-07/revision-01.md), `T-UX-07-D` cerrada en `3d0c0e0`) sobre los servicios DEC-19 verificados de `T-STU-04` (`cd3e555`) y `T-STU-05` (`7868334`), integrada en `0434f16` y aprobada explícitamente por el propietario el 2026-11-23 («aprobada»). Sin pruebas de frontend ni comprobación manual de teclado por instrucción explícita del propietario.

## Alcance entregado

- **Frontera HTTP autenticada (`/api/v1/imports/*`):**
  - Manejador [`src/server/students/import_http.ts`](../../src/server/students/import_http.ts) y rutas Next.js App Router:
    - `POST /api/v1/imports/inspect` (`src/app/api/v1/imports/inspect/route.ts`) — lectura segura y sin mutación de encabezados CSV UTF-8 y XLSX sin macros/fórmulas.
    - `POST /api/v1/imports/preview` (`src/app/api/v1/imports/preview/route.ts`) — vista previa `ROSTER` DEC-19 con archivo multipart (<= 10 MB), `academicYearId`, `effectiveDate` y `columnMapping` validado.
    - `GET /api/v1/imports/[id]` (`src/app/api/v1/imports/[id]/route.ts`) — consulta reproducible de reporte.
    - `POST /api/v1/imports/[id]/commit` (`src/app/api/v1/imports/[id]/commit/route.ts`) — confirmación atómica con `Idempotency-Key` UUID y lectura acotada de hasta 1 MB para selecciones parciales de hasta 5 000 filas.
  - Todas las rutas exportan exclusivamente su método HTTP permitido y exigen sesión válida (`401`), MFA cuando corresponde (`403`), rol `ADMIN` vigente en `schoolId` (`403`), mismo origen en escrituras (`403`) y cabeceras `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`.
- **Integración UI en `/workspace` (`Estudiantes → Padrón de estudiantes → Importar padrón`):**
  - Nuevos módulos [`public/workspace/imports.js`](../../public/workspace/imports.js) y [`public/workspace/imports.css`](../../public/workspace/imports.css) conectados en [`public/workspace/index.html`](../../public/workspace/index.html), [`public/workspace/roster.js`](../../public/workspace/roster.js) y [`public/workspace/workspace.js`](../../public/workspace/workspace.js), conservando intacto el menú lateral de cinco secciones del administrador.
  - Recorrido real de 3 pasos + resultado confirmado por servidor:
    1. Selección de año lectivo abierto, vigencia para cambios de sección y carga CSV/XLSX (rechazando macros y años cerrados).
    2. Mapeo automático y ajustable de encabezados a los campos del padrón (6 obligatorios + 4 opcionales).
    3. Revisión fila por fila con filtros (`Todas`, `Altas`, `Coincidencias`, `Diferencias`, `Rechazadas`), totales por sección resuelta, selección completa o parcial, modal de confirmación explícita y recuperación segura en reintentos usando el mismo `Idempotency-Key`.
    4. Resumen confirmado de 5 indicadores, descarga de informe CSV saneado contra fórmulas y retorno directo al padrón actualizado (ST-06).

## Verificaciones ejecutadas

- **Backend HTTP (`tests/unit/import-http.test.ts`):** **4 / 4 PASS** (inspección CSV y bloqueo de macros/origen/no-ADMIN, preview multipart con mapeo y rechazo de campos extra, detalle `GET` con sesión/MFA/método `405`, commit con origen/`Idempotency-Key`/selección parcial >4 KB de 500 claves/`409` por conflicto desde preview).
- **Sintaxis JS y TypeScript:** `node --check public/workspace/imports.js public/workspace/roster.js public/workspace/workspace.js` y `npm run typecheck` — **PASS** (0 errores).
- **Revisión independiente de seguridad, contrato y XSS (subagente solo lectura `research`, sin pruebas de frontend):** detectó 4 hallazgos (tope JSON de 4 KB en `commit` que limitaría selecciones parciales >250 filas, `confirmDialog.returnValue` persistente al pulsar Escape o `dispose()`, guardas de `generation`/`disposed` y `reload()` en curso, bloqueo de botones Volver/Quitar mientras `busy`), todos corregidos y reverificados con veredicto **PASS**.
- **No ejecutado (por instrucción explícita del propietario del 2026-11-23):** pruebas de frontend/DOM, comprobación manual de teclado real, inspección visual automática en navegador y suite global completa.

## Riesgo y continuación

- **Riesgo:** elementos 2 y 3 (frontera HTTP autenticada `/api/v1/imports/*` con carga multipart y extensión compartida de `workspace.js` / `roster.js`).
- **Próxima acción:** revisión visual del propietario sobre `Estudiantes → Padrón de estudiantes → Importar padrón` en `/workspace` para aprobar y cerrar `T-UX-07-I` como `DONE`.
