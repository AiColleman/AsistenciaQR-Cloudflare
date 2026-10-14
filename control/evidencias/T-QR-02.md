# Evidencia de Implementación — T-QR-02: Carnets individuales y lotes por sección

## 1. Identificación y Requisitos
- **Tarea:** `T-QR-02`
- **Requisito Funcional:** `RF-QR-02`
- **Bloque:** 05 — Credenciales y Carnets QR
- **Fecha de Verificación:** 2026-10-13
- **Ambiente:** PostgreSQL 18.6 oficial (`127.0.0.1:5432/asistencia_escolar_v3`), Node.js v22, Vitest v3.2.7

---

## 2. Reglas Críticas Demostradas
1. **Reimpresión Individual sin Rotación de Token (`getCard`):**
   - La reimpresión o descarga del carnet vigente de un estudiante recupera el artefacto PDF privado existente y su checksum sin alterar el token opaco, sin revocar la credencial y sin generar emisiones duplicadas.
   - El token activo sigue siendo 100 % escaneable en puerta y aula.
   - Cada descarga queda registrada inmutablemente en `app.audit_events` con acción `CARD_DOWNLOADED`.
2. **Generación de Lotes por Sección (`createCardBatch`):**
   - Permite compilar los carnets de todos los estudiantes activamente matriculados en una sección escolar anual.
   - Si un estudiante ya posee una credencial `ACTIVE` vigente y no se solicita `forceReissue`, el generador compila su carnet vigente sin emitir credenciales adicionales ni alterar su token.
   - Solo emite nuevas credenciales para estudiantes que aún no cuenten con carnet activo.
   - Todo lote genera un registro trazable en `app.card_batches` y sus asociaciones en `app.card_batch_items` con el flag `reissued`.
3. **Protección Contra Duplicación Accidental en Lotes Repetidos:**
   - La ejecución duplicada de lotes sobre una misma sección verifica el estado actual de los estudiantes y compila los carnets vigentes existentes (`reissued = false`), garantizando que la cantidad total de credenciales activas permanezca invariable.
4. **Seguridad y Aislamiento Multitenant:**
   - Ambas operaciones (`getCard`, `createCardBatch`) están estrictamente restringidas a personal con rol `ADMIN` vigente.
   - Intentos por usuarios con rol docente o sin permisos son rechazados con `ForbiddenError`.
   - Secciones sin estudiantes matriculados son rechazadas con `ValidationError`.
   - Búsquedas de carnets para estudiantes inexistentes o de otra escuela son rechazadas con `NotFoundError`.

---

## 3. Pruebas Ejecutadas y Resultados (Vitest)
- **Suite de Pruebas:** `tests/integration/qr-cred-02.test.ts`
- **Casos Probados:**
  - `TC-QR-02-P`:
    - Reimpresión de carnet vigente (`getCard`) sin rotar el token, confirmando que sigue activo y escaneable para puerta y aula, con auditoría `CARD_DOWNLOADED`.
    - Generación de lote por sección (`createCardBatch`) emitiendo credenciales para alumnos nuevos y compilando credenciales activas existentes sin duplicación.
  - `TC-QR-02-N`:
    - Rechazo de descarga de carnet a actores sin autorización (`ForbiddenError`).
    - Protección contra lotes duplicados: múltiples generaciones de lote no emiten credenciales adicionales ni duplican tokens activos.
    - Rechazo de descarga para estudiante inexistente o de otra institución (`NotFoundError`).
    - Rechazo de generación de lote para secciones vacías (`ValidationError`).

---

## 4. Métricas de Pruebas TDD
- **Pruebas previas:** 188
- **Pruebas nuevas:** 6
- **Total acumulado:** 194
- **Archivos de pruebas pasando:** 23 / 23 (100 %)

---

## 5. Artefactos Modificados / Creados
- `db/migrations/020_card_batches_schema.sql` (Migración de tablas `app.card_batches` y `app.card_batch_items`)
- `db/migrations/020_card_batches_schema.down.sql` (Script de rollback)
- `src/server/credentials/credential_service.ts` (Implementación de `getCard`, `createCardBatch` y extensiones en `PdfCardGenerator`)
- `tests/integration/qr-cred-02.test.ts` (Suite de pruebas de integración con PostgreSQL real)
- `control/estado_implementacion.md` (Actualizado a `DONE`)
- `odd/tasks/credenciales-qr-v3.md` (Tracking ODD: T-QR-02 completada, 2/3)
