# Evidencia de Implementación — T-STU-02: Fotografía privada

## 1. Identificación y Requisitos
- **Tarea:** `T-STU-02`
- **Requisito Funcional:** `RF-STU-02`
- **Bloque:** 03 — Estudiantes y Matrícula
- **Fecha de Verificación:** 2026-10-13
- **Ambiente:** PostgreSQL 18.6 oficial (`127.0.0.1:5432/asistencia_escolar_v3`), Node.js v22, Vitest v3.2.7

---

## 2. Reglas Críticas Demostradas
1. **Validación e Ingesta Segura de Fotografías:**
   - Límite estricto de 2 MB y formatos admitidos (`image/jpeg`, `image/png`, `image/webp`).
   - Verificación estricta de bytes mágicos (*magic bytes*); rechazo categórico de archivos ejecutables, scripts o HTML encubiertos con `ValidationError`.
2. **Sanitización y Eliminación Forzosa de Metadatos EXIF:**
   - Purgado determinista de segmentos `APP1` en JPEG (metadatos EXIF, coordenadas GPS, marcas de cámara) y chunks auxiliares en PNG/WebP.
   - Constatado en pruebas: la imagen persistida en base de datos no contiene trazas de metadatos EXIF ni de hardware del dispositivo de captura.
3. **Almacenamiento Privado y Versionado (`app.student_photos`):**
   - Una única fotografía activa por estudiante (`idx_student_photos_active`). La subida de una nueva foto transiciona la anterior a `SUPERSEDED` e incrementa la versión.
   - Hash SHA-256 para integridad criptográfica y auditoría append-only en `app.audit_events` (`STUDENT_PHOTO_UPLOADED`).
4. **Visualización Protegida por URLs Firmadas de Corta Duración:**
   - La fotografía no se expone mediante rutas estáticas públicas ni predecibles.
   - Generación de tokens firmados mediante HMAC-SHA256 con expiración breve (TTL por defecto 5 minutos).
   - Acceso con token expirado o firma manipulada es rechazado de inmediato con `ForbiddenError`.
5. **Control de Acceso y Autorización:**
   - Solo usuarios con rol institucional `ADMIN` vigente pueden subir o actualizar fotografías (`ForbiddenError` para otros roles).
   - Personal con asignación o rol institucional activo (`ADMIN`, `TEACHER`, `CONTROL_STAFF`) puede solicitar la URL firmada para la verificación de identidad en puerta o aula.

---

## 3. Pruebas Ejecutadas y Resultados (Vitest)
- **Suite de Pruebas:** `tests/integration/student-stu-02.test.ts`
- **Casos Probados:**
  - `TC-STU-02-P`:
    - Subida de fotografía JPEG sintética con payload EXIF real por ADMIN.
    - Comprobación en base de datos de la remoción completa de EXIF y marcas de cámara.
    - Generación de URL firmada temporal (`getSignedPhotoUrl`).
    - Entrega exitosa del buffer binario de la imagen utilizando el token firmado (`getPhotoByToken`).
    - Solicitud de URL firmada y visualización autorizada por docente asignado a la escuela.
    - Reemplazo y versionado de fotografía (versión 1 SUPERSEDED, versión 2 ACTIVE).
  - `TC-STU-02-N`:
    - Rechazo de archivo malicioso con `<script>` embebido (`ValidationError`).
    - Rechazo de archivo que no sea imagen o con magic bytes inválidos (`ValidationError`).
    - Rechazo de archivo que supere el límite máximo de 2 MB (`ValidationError`).
    - Rechazo de acceso a fotografía con token firmado expirado (`ForbiddenError`).
    - Rechazo de acceso a fotografía con token firmado alterado o firma inválida (`ForbiddenError`).
    - Rechazo de `uploadPhoto` por usuario con rol `TEACHER` u otro no-ADMIN (`ForbiddenError`).
    - Rechazo de operaciones para estudiante inexistente o de otra escuela (`NotFoundError`).

---

## 4. Métricas de Pruebas TDD
- **Pruebas previas:** 126
- **Pruebas nuevas:** 8
- **Total acumulado:** 134
- **Archivos de pruebas pasando:** 15 / 15 (100 %)

---

## 5. Artefactos Modificados / Creados
- `db/migrations/012_student_photos_schema.sql` (Migración de tabla `app.student_photos`, índices y permisos)
- `db/migrations/012_student_photos_schema.down.sql` (Script de rollback)
- `src/server/contracts/dtos/student.ts` (DTOs `StudentPhotoMetadata`, `SignedPhotoUrl`, `StudentPhotoStatus`)
- `src/server/students/image_sanitizer.ts` (Módulo de sanitización y remoción determinista de EXIF)
- `src/server/students/student_service.ts` (Métodos `uploadPhoto`, `getSignedPhotoUrl`, `getPhotoByToken`, `getPhotoMetadata`)
- `tests/integration/student-stu-02.test.ts` (Suite de pruebas de integración con PostgreSQL real)
- `control/estado_implementacion.md` (Actualización de estado)
- `odd/tasks/estudiantes-matricula-v3.md` (Tracking ODD)
