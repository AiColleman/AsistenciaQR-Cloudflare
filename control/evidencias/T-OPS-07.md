# Evidencia de Implementación: T-OPS-07 (RF-OPS-07)

## Datos de la Tarea
- **ID:** T-OPS-07
- **Requisito:** RF-OPS-07 (Respaldo completo)
- **Operaciones:** `createFullBackup`, `verifyBackup`, `listBackups`
- **Contratos:** DTOs y schemas en `src/server/contracts/dtos/backup.ts` (`BackupTypeSchema`, `BackupStatusSchema`, `CreateBackupInputSchema`, `DatabaseDumpManifestSchema`, `StorageObjectsManifestSchema`, `BackupManifestSchema`, `FullBackupPackageSchema`, `VerifyBackupResultSchema`, `BackupRecordSchema`)
- **Módulos:**
  - `db/migrations/040_backups_schema.sql` (migración de tabla `app.backups` con constraints, RLS, permisos e índices)
  - `db/migrations/040_backups_schema.down.sql` (rollback de migración 040)
  - `src/server/contracts/dtos/backup.ts` (contratos formales de respaldo, manifest, cifrado y verificación)
  - `src/server/contracts/dtos/index.ts` (exportación centralizada de DTOs)
  - `src/server/operations/backup_service.ts` (servicio de respaldo completo cifrado AES-256-GCM, manifests, checksums SHA-256 y verificación de completitud)
  - `tests/integration/backup-ops-07.test.ts` (suite de verificación TDD con PostgreSQL 18.6 real)
- **Commit:** `c396682`
- **Estado:** DONE
- **Fecha:** 2026-10-15
- **Entorno:** PostgreSQL 18.6 real, Node.js v26.7.0, Vitest v3.2.7

## Métricas TDD Continuas del Bloque 12 (Operación y Seguridad)
- **Pruebas previas del bloque:** 55 pruebas (14 de `T-OPS-01`, 4 de `T-OPS-02`, 6 de `T-OPS-03`, 8 de `T-OPS-04`, 11 de `T-OPS-05`, 12 de `T-OPS-06`)
- **Pruebas implementadas en esta tarea:** 10 pruebas (5 positivas `TC-OPS-07-P`, 5 negativas `TC-OPS-07-N`)
- **Total acumulado del Bloque 12 al cerrar T-OPS-07:** 65 pruebas (100% Pass)
- **Tasa de éxito de la tarea:** 100% (10/10 passing en 2.65s)

## Comportamiento Implementado
1. **Generación de Respaldo Completo con Manifest y Checksums SHA-256 (TC-OPS-07-P-01 / TC-OPS-07-P-02):**
   - **Criterio de aceptación positivo obligatorio:** «Manifest y checksum cubren fotos, carnets y relaciones».
   - `createFullBackup` extrae de forma consistente tanto la base de datos relacional (estudiantes, vínculos apoderado-estudiante `app.guardian_student_links`) como los objetos de almacenamiento (fotografías privadas `app.student_photos`, carnets y credenciales QR `app.student_qr_credentials`).
   - Calcula checksums SHA-256 independientes para fotos (`photosChecksumSha256`), credenciales/carnets (`credentialsChecksumSha256`), dump de datos relacionales (`database.checksumSha256`), configuración escolar y el manifest completo (`manifestChecksumSha256`).
   - Registra auditoría inmutable en `app.audit_events` como `BACKUP_CREATED`.

2. **Verificación Criptográfica y Completitud (TC-OPS-07-P-03):**
   - `verifyBackup` valida de extremo a extremo que el manifest no haya sido adulterado, que los hashes SHA-256 coincidan exactamente y que los objetos de almacenamiento requeridos estén presentes.
   - Si la verificación resulta exitosa, actualiza el estado del registro a `VERIFIED` con marca de tiempo `verified_at` y el identificador del verificador.

3. **Cifrado Fuerte AES-256-GCM y Destino Secundario Independiente (TC-OPS-07-P-04):**
   - El payload del respaldo se cifra utilizando `AES-256-GCM` con clave derivada, vector de inicialización (IV) de 12 bytes y etiqueta de autenticación (authTag) de 16 bytes.
   - El manifest y el paquete definen el destino secundario independiente aislado (`ISOLATED_SECONDARY_STORAGE`), fuera del storage primario operativo, cumpliendo con la segregación exigida en docs/18 §4.

4. **Invocación Desatendida por Scheduler / Servicio del Sistema (TC-OPS-07-P-05):**
   - Soporte para llamadas automatizadas del scheduler (`SYSTEM_SCHEDULER` / `INTERNAL_SERVICE`), persistiendo `null` como actor en claves foráneas relacionales y autorizando la generación del respaldo periódico sin requerir una cuenta interactiva.

5. **Invariante de Fallo Obligatorio y Casos Negativos (TC-OPS-07-N-01 a TC-OPS-07-N-05):**
   - **Invariante negativo obligatorio:** «Dump SQL sin objetos no se declara copia completa».
   - Un respaldo de tipo `DATABASE_ONLY` o sin objetos de storage declara `isComplete: false` en el manifest y al verificarse con `verifyBackup` retorna `isComplete: false`, `isValid: false`, señalando los componentes faltantes (`STORAGE_PHOTOS`, `STORAGE_CREDENTIAL_CARDS`).
   - Intentar invocar un respaldo `FULL` omitiendo explícitamente `includeStorageObjects: false` es rechazado de inmediato con `ValidationError`.
   - Usuarios sin permisos administrativos (docentes `TEACHER`, apoderados `GUARDIAN`) son rechazados con `ForbiddenError` al intentar generar, listar o verificar respaldos.
   - Paquetes con manifest adulterado o checksum discrepante fallan la verificación criptográfica (`manifestChecksumValid: false`).
   - Consultar o verificar un respaldo inexistente lanza `NotFoundError`.

## Verificación Automatizada (TDD)
- **Suite de prueba:** `tests/integration/backup-ops-07.test.ts`
- **Resultados:** 10 tests ejecutados, 10 exitosos (100% GREEN) en 2.65s sobre PostgreSQL 18.6 real:
  - `TC-OPS-07-P-01`: Administrador genera respaldo completo con manifest y checksums SHA-256 (createFullBackup).
  - `TC-OPS-07-P-02`: El manifest y checksum cubren fotos, carnets y relaciones apoderado-estudiante (RF-OPS-07).
  - `TC-OPS-07-P-03`: Verificación de integridad criptográfica y completitud del respaldo (verifyBackup).
  - `TC-OPS-07-P-04`: Cifrado AES-256-GCM y separación a destino secundario independiente.
  - `TC-OPS-07-P-05`: Credencial de servicio de sistema invoca generación periódica de respaldo.
  - `TC-OPS-07-N-01`: Dump SQL sin objetos de almacenamiento no se declara copia completa (Invariante Negativo obligatorio).
  - `TC-OPS-07-N-02`: Intentar generar un backup de tipo FULL omitiendo explícitamente objetos de almacenamiento lanza ValidationError.
  - `TC-OPS-07-N-03`: Usuario docente (TEACHER) o apoderado (GUARDIAN) intentando generar o verificar respaldos es rechazado con ForbiddenError.
  - `TC-OPS-07-N-04`: Paquete con manifest adulterado o checksum no coincidente falla la verificación criptográfica.
  - `TC-OPS-07-N-05`: Consultar o verificar respaldo inexistente lanza NotFoundError.

## Estado Final y Trazabilidad
- **Requisito RF-OPS-07:** CUMPLIDO AL 100%.
- **Siguiente Tarea Elegible:** `T-OPS-08` (Restauración y reconciliación, RF-OPS-08).
