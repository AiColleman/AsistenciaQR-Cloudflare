# Evidencia — T-UX-06-I · Padrón de estudiantes

**Estado:** DONE. Integración real del diseño aprobado ([ST-06 revisión 02](../../design/ST-06/revision-02.md), `T-UX-06-D` cerrada en `c79917f`) sobre el backend adaptado de `T-STU-03` (`e94ea7f`), integrada en `7384cf2` y aprobada explícitamente por el propietario el 2026-11-23 («apruealo ya la pantalla 6»). Sin pruebas de frontend ni comprobación manual de teclado por instrucción del propietario.

## Alcance entregado

- **Frontera HTTP autenticada (`GET /api/v1/roster`):**
  - Nueva ruta `src/app/api/v1/roster/route.ts` y manejador `studentHttp.roster` en `src/server/students/student_http.ts`.
  - Exige sesión válida (`401`), verificación MFA cuando corresponde (`403`), rol `ADMIN` vigente en `schoolId` (`403`), lista blanca estricta de parámetros de consulta (`422` ante parámetros desconocidos o duplicados), método `GET` exclusivo (`405` con `Allow: GET`) y cabeceras `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`.
  - Conecta con `StudentService.listRoster` (año lectivo, nivel, grado, sección, turno, búsqueda por nombre o código y paginación por cursor). Si la institución aún no tiene años lectivos y no se envió `academicYearId`, responde lista vacía sin fabricar error; si se envía un `academicYearId` ajeno o inexistente, devuelve `404`.
- **Integración UI en `/workspace` (`Estudiantes → Padrón de estudiantes`):**
  - Nuevos módulos `public/workspace/roster.js` y `public/workspace/roster.css` integrados en `public/workspace/index.html` y `public/workspace/workspace.js`, conservando intacto el menú lateral aprobado de cinco secciones (sin submenús inventados) y sin afectar roles no administradores.
  - Filtros en cascada conectados a `/api/v1/academic-years` y `/api/v1/structure` (Año lectivo, Nivel, Grado, Sección, Turno) y búsqueda por nombre/código hacia `/api/v1/roster`.
  - Navegación directa desde cualquier fila del padrón hacia su ficha individual en ST-05 (`public/workspace/students.js` con filtro inicial por código) para edición, foto o desactivación local.
  - Cobertura de estados reales: cargando, padrón sin importar, búsqueda sin coincidencias, año cerrado en solo consulta (deshabilita *Importar padrón* y conserva historial), error de consulta con reintento, sin conexión, sesión vencida y acceso restringido. El botón **Importar padrón** muestra aviso honesto mientras se integra ST-07.

## Verificaciones ejecutadas

- **Backend HTTP (`tests/unit/student-http.test.ts`):** RED observado (1 fallo antes del handler) → **6/6 PASS** tras implementar `studentHttp.roster` (sesión 401, método 405, filtros y respuesta 200, parámetro inválido 422, rol no admin 403).
- **Sintaxis JS y TypeScript:** `node --check public/workspace/roster.js public/workspace/students.js public/workspace/workspace.js` y `npm run typecheck` — **PASS** (0 errores).
- **Revisión independiente de seguridad y contratos (solo lectura, sin pruebas de frontend):** verificó auth/MFA/ADMIN, lista blanca de parámetros, cabeceras `no-store`/`nosniff`/`no-referrer`, aislamiento entre colegios (`404` ante `academicYearId` ajeno), escape XSS en todo valor del servidor, preservación del menú lateral de 5 secciones y roles no administradores, y limpieza de ciclos de vida. Detectó `export const POST` redundante en `src/app/api/v1/roster/route.ts` (corregido: la ruta exporta únicamente `GET`) y limpieza `root.innerHTML = ''` en `dispose()` (aplicada).
- **No ejecutado (por instrucción explícita del propietario del 2026-11-23):** pruebas de frontend/DOM, comprobación manual de teclado real, inspección visual automática en navegador y suite global completa.

## Riesgo y continuación

- **Riesgo:** elementos 2 y 3 (frontera autenticada privada `GET /api/v1/roster` y extensión compartida de `student_http.ts` / `workspace.js`).
- **Próxima acción:** valoración visual del propietario sobre `Estudiantes → Padrón de estudiantes` en `/workspace`. Una vez aprobada, cerrar `T-UX-06-I` como `DONE` y continuar con `T-UX-07-D` / `T-STU-04`.
