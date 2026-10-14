# Evidencia de Implementación — T-QR-01: Emisión y activación segura de credenciales QR

## 1. Identificación y Requisitos
- **Tarea:** `T-QR-01`
- **Requisito Funcional:** `RF-QR-01`
- **Bloque:** 05 — Credenciales y Carnets QR
- **Commit:** `ee2f17d`
- **Fecha de Verificación:** 2026-10-13
- **Ambiente:** PostgreSQL 18.6 oficial (`127.0.0.1:5432/asistencia_escolar_v3`), Node.js v22, Vitest v3.2.7

---

## 2. Reglas Críticas Demostradas
1. **Emisión en PENDING y Generación Fuera de Transacción:**
   - La credencial se registra inicialmente en estado `PENDING` en `app.student_qr_credentials`.
   - La preparación y almacenamiento del archivo PDF privado del carnet se ejecuta fuera de la transacción de base de datos.
   - Solo se activa la credencial (`ACTIVE`) si el PDF privado utilizable existe y se comprueba su checksum SHA-256.
2. **Protección Contra Pérdida Accidental de Carnet Previo (TC-QR-01-N):**
   - Se demostró exhaustivamente que si la generación del artefacto PDF falla (por error de renderizado, disco o red), la emisión se aborta limpiamente y el carnet anterior válido del estudiante **permanece 100 % activo y utilizable**.
3. **Regla Estricta: Un Solo Token QR Activo por Estudiante:**
   - Al emitirse exitosamente una nueva credencial (reposición o rotación), la credencial anterior pasa a estado `REVOKED` con motivo `'Rotación por nueva emisión'` de forma atómica en la misma transacción donde la nueva pasa a `ACTIVE`.
   - La base de datos garantiza la unicidad mediante el índice parcial condicional `idx_student_single_active_cred` (`WHERE status = 'ACTIVE'`).
4. **Seguridad del Token Opaco (ADR-05):**
   - El token es una cadena aleatoria criptográfica de 256 bits (`randomBytes(32).toString('hex')`).
   - La base de datos almacena exclusivamente el hash SHA-256 (`token_hash`), jamás el token en texto plano.
   - El código QR no expone DNI, nombres ni credenciales de acceso.
5. **Aislamiento Multitenant y Seguridad de Roles:**
   - Solo administradores vigentes (`ADMIN`) pueden emitir credenciales. Intentos de otros roles son rechazados con `ForbiddenError`.
   - Intentos de emitir o consultar credenciales de otra escuela son rechazados con `NotFoundError`.

---

## 3. Pruebas Ejecutadas y Resultados (Vitest)
- **Suite de Pruebas:** `tests/integration/qr-cred-01.test.ts`
- **Casos Probados:**
  - `TC-QR-01-P`:
    - Emisión exitosa de credencial en PENDING con PDF verificado y activación atómica en PostgreSQL real.
    - Confirmación de almacenamiento seguro por hash (sin token plano en base de datos).
    - Resolución y lookup de identidad de estudiante mediante escaneo del token activo.
    - Emisión de reposición: revocación atómica del carnet anterior y activación del nuevo, garantizando un solo carnet activo.
    - Rechazo inmediato del carnet anterior revocado en lookup.
    - Auditoría append-only inmutable en `app.audit_events` (`QR_CREDENTIAL_ISSUED`).
  - `TC-QR-01-N`:
    - Demostración de que el fallo en la generación de PDF no deja al alumno sin su carnet previo por accidente.
    - Rechazo de emisión para estudiante de otra escuela (`NotFoundError`).
    - Rechazo de emisión sin rol `ADMIN` vigente (`ForbiddenError`).
    - Rechazo de lookup con token alterado o inexistente (`NotFoundError`).

---

## 4. Métricas de Pruebas TDD
- **Pruebas previas:** 183
- **Pruebas nuevas:** 5
- **Total acumulado:** 188
- **Archivos de pruebas pasando:** 22 / 22 (100 %)

---

## 5. Artefactos Modificados / Creados
- `db/migrations/019_qr_credentials_schema.sql` (Migración de tabla `app.student_qr_credentials` e índices)
- `db/migrations/019_qr_credentials_schema.down.sql` (Script de rollback)
- `src/server/credentials/credential_service.ts` (Implementación de `CredentialService` con `issueCredential`, `getActiveCredential`, `lookupCredentialByToken`)
- `tests/integration/qr-cred-01.test.ts` (Suite de pruebas de integración con PostgreSQL real)
- `control/estado_implementacion.md` (Actualizado a `DONE`)
- `odd/tasks/credenciales-qr-v3.md` (Tracking ODD: T-QR-01 completada, 1/3)
