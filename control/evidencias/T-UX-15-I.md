# Evidencia — T-UX-15-I · Integración de Asistencia en aula unificada (ST-15 · DEC-17, DEC-18, DEC-20, DEC-21)

**Estado:** DONE (cierre directo conforme a la regla permanente del propietario del 2026-11-24 tras aprobación de `T-UX-15-D` en `6e39681`, pruebas enfocadas de backend en verde, `typecheck` PASS y verificación independiente de seguridad PASS; la revisión visual integral y ajustes UX se efectuarán al completar las 6 pantallas `DEC-20` mediante simulación con dataset sintético).

## Comportamiento entregado
1. **Reglas de negocio y concurrencia en `ClassroomService` (`DEC-18`, `DEC-20`, `DEC-21`):**
   - `getClassroomBoard`: pizarra gradual diaria para `TEACHER` (disponibles arriba con tutoría sugerida primero; secciones tomadas por otro docente o cerradas abajo en gris bloqueadas con responsable y avance, sin exponer PII de otras secciones) y **Monitor en Tiempo Real de Aulas** para `ADMIN` (4 KPIs en vivo, secciones del día, alertas >45 min, catálogo de docentes/administradores activos para toma de control/reapertura e interruptor `DEC-20`).
   - `startClassSession`: permite a cualquier `TEACHER` vigente de la misma institución reclamar una sección `PLANNED` aplicando el límite estricto **`1 docente = máximo 1 lista abierta simultánea`** (`TEACHER_ALREADY_HAS_OPEN_SESSION`), bloqueando `class-owner:${schoolId}:${actorId}` antes de `class_sessions FOR UPDATE` en orden canónico.
   - `releaseEmptySession`: liberación inmediata y atómica `OPEN -> PLANNED` («Cancelar apertura») únicamente con 0 registros activos confirmados y auditoría `CLASS_SESSION_RELEASED_EMPTY`; bloquea con `SESSION_HAS_CONFIRMED_RECORDS` apenas existe ≥1 confirmado.
   - `getSessionDetail`: detalle en vivo estrictamente restringido a `ADMIN` (en modo solo lectura `isReadOnly: true` sin interrumpir al docente) o al `ownerId` activo; bloquea exposición de PII a otros docentes (`ALTA-2`).
   - Endurecimiento de `createScanContext`, `previewQr`, `previewManual`, `confirmClass`, `invalidateOpenResult`, `previewClassClose`, `closeClassSession`, `requestTransfer`, `acceptTransfer`, `takeOverSession`, `previewClassReopen`, `reopenClassSession`, `endScanContextOwned` y `getActivePreviewPrivatePhoto` (bloqueo `schools FOR SHARE` por `class_enabled`, orden canónico sin deadlocks AB-BA, idempotencia atómica dentro de transacción con limpieza de `PENDING` en error, exclusión de cuentas inactivas, inclusión de «No registrado» en `previewClassReopen` bajo `DEC-18`, y cierre de contextos/previews `CLASS` al desactivar Aula en `GateService.updateChannelConfig`).
2. **Capa HTTP autenticada (`/api/v1/classroom/*`):**
   - [`src/server/classroom/classroom_http.ts`](../../src/server/classroom/classroom_http.ts) y 17 rutas App Router en `src/app/api/v1/classroom/**/route.ts`: validación estricta de query params (sin tokens QR en URL), CSRF (`requireJsonOrigin`), sesión + MFA, `Idempotency-Key` UUID unificado en `runPgIdempotent` sin doble envoltura, proxy privado de fotografía oficial sin EXIF (`/api/v1/classroom/previews/[id]/photo?schoolId=...`), saneamiento de `photoUrl: null` en `closePreview` (`MEDIA-3`) y validación `ADMIN` previa a idempotencia en operaciones administrativas.
3. **Integración en `/workspace` (separación total Docente vs. Administrador):**
   - [`public/workspace/classroom.js`](../../public/workspace/classroom.js), [`public/workspace/classroom.css`](../../public/workspace/classroom.css), [`public/workspace/workspace.js`](../../public/workspace/workspace.js) y [`public/workspace/index.html`](../../public/workspace/index.html):
     - **Docente (`TEACHER`):** barra lateral exclusiva de docente sin ítems de administración; Tiempo 1 (pizarra gradual) → candado de confirmación → Tiempo 2 (modo foco sin selector de otras secciones, botón «Cancelar apertura» con 0 registros, cámara QR/lector USB + ficha congelada 30 s sin tardanza ni falta, fallback manual sin carnet, rectificación en abierto y cierre con resumen «No registrado»).
     - **Administrador (`ADMIN`):** pestañas `Control de puerta` y `Monitor de aulas` bajo `Asistencia`, interruptor `DEC-20` (*Módulo de aula*), KPIs en tiempo real con refresco automático cada 20 s, inspección en vivo sin interrumpir, destrabe/toma de control, apertura de emergencia y reapertura auditada.

## Verificaciones ejecutadas
- **Sintaxis cliente (sin pruebas de frontend ni navegador automático por instrucción del propietario):**
  - `node --check public/workspace/classroom.js` — **PASS**
  - `node --check public/workspace/workspace.js` — **PASS**
- **Chequeo de tipos:** `npm run typecheck` (`tsc --noEmit`) — **PASS** (0 errores).
- **Pruebas nuevas:**
  - `tests/unit/classroom-http.test.ts`: **5/5 PASS** (auth/MFA/`mode=admin`, QR solo por POST + proxy foto privada, `startSession`/`releaseEmpty` + CSRF + `Idempotency-Key`, idempotencia sin doble envoltura + saneamiento `closePreview`, `takeOver`/`reopen` solo ADMIN).
  - Nuevos casos `DEC-20`/`DEC-21`/`ALTA-2` en `tests/integration/classroom-cla-02.test.ts`: **PASS** (15/15 en el archivo).
- **Regresiones y reejecuciones enfocadas de backend (PostgreSQL real, `--no-file-parallelism`):**
  - `tests/unit/gate-http.test.ts` (6/6 PASS), `tests/integration/workspace-context.test.ts` (6/6 PASS), `tests/integration/classroom-cla-01.test.ts` a `classroom-cla-12.test.ts`: **143/143 PASS** (15/15 archivos en verde tras el ajuste del snapshot unido en `closeClassSession` y la reejecución enfocada de `classroom-cla-09.test.ts`: 13/13 PASS).
- **Verificación independiente de seguridad y concurrencia (`verify`, subagente `7b04502a-09f6-46a6-a328-c49b2ec17661`):**
  - Pasada 1 detectó 8 hallazgos (`ALTA-1..3`, `MEDIA-1..3`, `BAJA-1..2`), todos remediados.
  - Pasada 2 verificó los 8 hallazgos sobre disco con resultado **`PASS`** (0 hallazgos abiertos).

## Revisión de Aula docente · 2026-12-01

- El propietario aprobó E5 con «entonces ya no, integra la pnatalla de que hiciste». [Prototipo de Figma](https://www.figma.com/design/rX1gjginmpFotJAcMyARyM/Asistencia-Escolar-v3?node-id=274-124).
- La vista React se abre en Asistencia en aula para el rol Docente. Presenta el cuaderno 2D aprobado como PNG local de 242 × 154, el padrón institucional y diálogos centrados. El servidor confirma el registro antes del check. La cámara vuelve a leer al confirmar la ficha.
- La apertura verifica el destino de la lista. El registro manual pide motivo y verificación de identidad. Se puede rectificar una asistencia de la lista abierta. El cierre consulta el resumen versionado y muestra los nombres pendientes. La lista cerrada propia se consulta desde secciones.
- Regresión focalizada `npm.cmd test -- tests/unit/classroom-http.test.ts` con 5/5 PASS. La revisión reutiliza las operaciones existentes de Aula. Tipado del árbol actual y candidato aislado PASS, reejecutados tras corregir el contexto del primer registro manual.
- Revisión independiente S1/S2/S6 PASS. Se comprobaron alcance, primer registro manual, claves de reintento, foto privada, lectura QR por POST y cierre. La validación visual y con lector físico corresponde a la simulación integral.
- `Risk: items 2, 4` por el alcance del padrón y la concurrencia de escaneo y cierre. Sigue E6, Portal familiar.

## Revisión por grados · 2026-12-03

- Revisión 04 de Figma aprobada con «adelante» e integrada en `src/ui/screens/classroom/TeacherClassroomScreen.tsx`. [Diseño y referencias 21st](../../design/ST-15/revision-04.md).
- Un grado desplegado a la vez, filas compactas de sección, contadores del padrón de la jornada, horario recibido del servidor, cuaderno 2D local reducido y estado fuera de horario con próxima apertura real. No se incorporaron cantidades ni horarios sintéticos del prototipo al código.
- Se conservaron inicio con confirmación, consulta propia, estados, responsables, límites de operación y el controlador de actualización automática. El agrupamiento es de presentación por nivel, turno y grado; la selección del año y la ventana operativa siguen en el servidor.
- `npm.cmd run typecheck` PASS; `git diff --check` PASS. Sin pruebas de frontend, navegador automático ni pruebas de backend ajenas a esta modificación de presentación. Las operaciones de registro y cierre no cambiaron. `Risk: none`.
- Ruta local `/workspace` HTTP 200 en la comprobación final; recurso del cuaderno PNG 242 × 154 no vacío. La instancia auxiliar de desarrollo se cerró, preservando el servidor original del puerto 3000.

## Riesgos y próximo ID elegible
- `Risk: item 2, 3, 4 (control de roles/PII, contratos HTTP /api/v1/classroom/* y bloqueos de concurrencia — mitigado con verificación independiente PASS y 143/143 pruebas backend en verde)`
- **Próximo ID elegible (`DEC-20`, Pantalla 3 de 6):** `T-UX-08-D` — Usuarios, docentes, asignaciones y permisos (`ST-08`).
