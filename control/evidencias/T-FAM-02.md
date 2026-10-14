# Evidencia de Implementación — T-FAM-02: Contactos y recuperación familiar

## 1. Identificación y Requisitos
- **Tarea:** `T-FAM-02`
- **Requisito Funcional:** `RF-FAM-02`
- **Bloque:** 04 — Familias y Apoderados
- **Commit:** `803f866`
- **Fecha de Verificación:** 2026-10-13
- **Ambiente:** PostgreSQL 18.6 oficial (`127.0.0.1:5432/asistencia_escolar_v3`), Node.js v22, Vitest v3.2.7

---

## 2. Reglas Críticas Demostradas
1. **Activación de Contacto Únicamente Tras Verificación Formal:**
   - La solicitud de cambio de contacto (`changeFamilyContact`) registra la intención en `app.guardian_contact_verifications` en estado `PENDING` con código/token de verificación y expiración a 15 minutos.
   - En `app.guardians`, los datos de teléfono/email permanecen inmutados hasta que se invoca `verifyFamilyContact`.
   - Una vez verificado, el contacto se actualiza de forma atómica incrementando la versión del registro (`version = version + 1`).
2. **Inmutabilidad Absoluta de Vínculos y Permisos:**
   - Se demostró exhaustivamente que modificar o actualizar el contacto de un apoderado **jamás altera** los vínculos existentes con sus representados (`app.guardian_student_links`), ni revoca accesos vigentes, ni modifica los roles de cuenta (`app.account_roles`), los cuales permanecen inalterados en `GUARDIAN`.
   - No se afectan cuentas, roles ni datos de otros apoderados o estudiantes.
3. **Asistencia Institucional Auditada:**
   - Para situaciones donde el apoderado no tiene acceso a sus canales previos (pérdida de chip/correo), un administrador (`ADMIN`) puede asistir institucionalmente en la modificación y verificación del contacto.
   - Se exige motivo formal explícito (mínimo 10 caracteres) tanto en la solicitud como en la confirmación.
   - Queda trazabilidad inmutable en `app.audit_events` con el `actor_id` del administrador responsable.
4. **Rechazos y Seguridad Estricta:**
   - Códigos o tokens incorrectos son rechazados con `ValidationError` y no mutan el contacto.
   - Verificaciones expiradas (reloj avanzado más allá de 15 minutos) son marcadas como `EXPIRED` y rechazadas con `ValidationError`.
   - Reintento sobre una verificación ya procesada es rechazado con `ConflictError`.
   - Solicitudes de roles no autorizados (e.g. `TEACHER` o apoderados ajenos) son rechazadas con `ForbiddenError`.
   - Intentos cruzados entre colegios son rechazados con `NotFoundError` garantizando el aislamiento multitenant.

---

## 3. Pruebas Ejecutadas y Resultados (Vitest)
- **Suite de Pruebas:** `tests/integration/family-fam-02.test.ts`
- **Casos Probados:**
  - `TC-FAM-02-P`:
    - Solicitud de cambio de teléfono por apoderado en autoservicio; verificación de que el dato anterior permanece activo hasta validar el código; activación exitosa y actualización atómica en `app.guardians`.
    - Asistencia institucional por `ADMIN` con motivo justificado para cambio de correo electrónico y verificación asistida.
    - Demostración de que los vínculos con estudiantes se mantienen 100 % intactos y activos tras los cambios de contacto.
    - Auditoría append-only inmutable de eventos `FAMILY_CONTACT_CHANGE_REQUESTED` y `FAMILY_CONTACT_VERIFIED`.
  - `TC-FAM-02-N`:
    - Demostración de que cambiar contacto no altera vínculos ni escala roles de cuenta.
    - Rechazo de verificación con código erróneo (`ValidationError`).
    - Rechazo de verificación con token/código expirado (`ValidationError`).
    - Rechazo de reuso de verificación completada (`ConflictError`).
    - Rechazo de usuarios no autorizados (`ForbiddenError`).
    - Rechazo de asistencia institucional con motivo insuficiente (< 10 caracteres) (`ValidationError`).
    - Rechazo de operaciones cruzadas entre colegios (`NotFoundError`).

---

## 4. Métricas de Pruebas TDD
- **Pruebas previas:** 175
- **Pruebas nuevas:** 8
- **Total acumulado:** 183
- **Archivos de pruebas pasando:** 21 / 21 (100 %)

---

## 5. Artefactos Modificados / Creados
- `db/migrations/018_guardian_contacts_schema.sql` (Migración de tabla `app.guardian_contact_verifications`)
- `db/migrations/018_guardian_contacts_schema.down.sql` (Script de rollback de migración 018)
- `src/server/families/family_service.ts` (Implementación de `changeFamilyContact` y `verifyFamilyContact`)
- `tests/integration/family-fam-02.test.ts` (Suite de pruebas de integración con PostgreSQL real)
- `control/estado_implementacion.md` (Actualizado a `DONE`)
- `odd/tasks/familias-apoderados-v3.md` (Tracking ODD: 2/2 tareas completadas — BLOQUE 04 FINALIZADO)
