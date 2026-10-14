# Evidencia de Implementación — T-QR-03: Revocación y reposición de credenciales QR

## 1. Identificación y Requisitos
- **Tarea:** `T-QR-03`
- **Requisito Funcional:** `RF-QR-03`
- **Bloque:** 05 — Credenciales y Carnets QR (Cierre de Bloque: 3/3 completadas)
- **Fecha de Verificación:** 2026-10-13
- **Ambiente:** PostgreSQL 18.6 oficial (`127.0.0.1:5432/asistencia_escolar_v3`), Node.js v22, Vitest v3.2.7

---

## 2. Reglas Críticas Demostradas
1. **Revocación Explícita e Inmediata (`revokeCredential`):**
   - La revocación formal de una credencial pasa su estado a `REVOKED`, registrando `revoked_at`, `revoked_by` y el motivo formal obligatorio (`revocation_reason`).
   - El token cesa de validar en puerta y aula en el mismo milisegundo: búsquedas posteriores con `lookupCredentialByToken` son rechazadas de inmediato con `NotFoundError`.
   - Se registra auditoría inmutable en `app.audit_events` con acción `QR_CREDENTIAL_REVOKED`.
2. **Reposición con Nuevo Token Seguro (`replaceCredential`):**
   - Emite una nueva credencial con un nuevo token de 256 bits (`status = 'ACTIVE'`) y artefacto PDF verificado.
   - Revoca atómicamente la credencial anterior registrando el motivo de reposición justificado (ej. código QR raspado o extravío).
   - El token anterior queda completamente invalidado mientras el nuevo token valida de inmediato.
   - Se preserva la regla estricta de unicidad: exactamente un token activo por estudiante (`idx_student_single_active_cred`).
3. **Regla Crítica TC-QR-03-N: Token Revocado entre Preview y Confirmación:**
   - Se implementó `validateCredentialForScan(schoolId, rawToken, expectedStudentId)` para verificar la vigencia de la credencial al momento de confirmar previews de asistencia.
   - Se demostró que si un token es revocado después de generar un preview de escaneo pero antes de confirmarlo, el intento de confirmación es abortado con `ConflictError`, impidiendo cualquier registro de asistencia con un token anulado.
4. **Validaciones Estrictas y Seguridad Multitenant:**
   - Revocación y reposición restringidas exclusivamente al rol `ADMIN` vigente (`ForbiddenError`).
   - Obligatoriedad de motivo justificado no vacío (`ValidationError`).
   - Detección de estados previos: intentar revocar una credencial ya revocada falla con `ConflictError`.
   - Aislamiento multitenant: intentar revocar credenciales de otra escuela o inexistentes falla con `NotFoundError`.
   - Estudiantes inactivos no pueden recibir reposición de credenciales (`ValidationError`).

---

## 3. Pruebas Ejecutadas y Resultados (Vitest)
- **Suite de Pruebas:** `tests/integration/qr-cred-03.test.ts`
- **Casos Probados:**
  - `TC-QR-03-P`:
    - Revocación explícita de credencial activa invalidando de inmediato su uso en puerta y aula, con registro en auditoría append-only.
    - Reposición de credencial (`replaceCredential`) activando nuevo token y revocando el anterior con motivo auditado.
  - `TC-QR-03-N`:
    - Rechazo de revocación sin rol `ADMIN` (`ForbiddenError`).
    - Rechazo de revocación sin motivo justificado (`ValidationError`).
    - Rechazo de revocación sobre credencial previamente revocada (`ConflictError`).
    - Rechazo de revocación de credencial inexistente o de otra institución (`NotFoundError`).
    - Demostración de regla crítica: token revocado entre preview y confirmación es abortado con `ConflictError` sin producir registro.
    - Rechazo de reposición para estudiante inactivo o dado de baja (`ValidationError`).

---

## 4. Métricas de Pruebas TDD
- **Pruebas previas:** 194
- **Pruebas nuevas:** 8
- **Total acumulado:** 202
- **Archivos de pruebas pasando:** 24 / 24 (100 %)

---

## 5. Artefactos Modificados / Creados
- `src/server/credentials/credential_service.ts` (Implementación de `revokeCredential`, `replaceCredential`, `validateCredentialForScan` y soporte de motivo en `issueCredential`)
- `tests/integration/qr-cred-03.test.ts` (Suite de pruebas de integración con PostgreSQL real)
- `control/evidencias/T-QR-03.md` (Documentación formal de evidencia)
- `control/estado_implementacion.md` (Actualizado a `DONE`)
- `odd/tasks/credenciales-qr-v3.md` (Tracking ODD: Bloque 05 completado al 100 %, 3/3)
