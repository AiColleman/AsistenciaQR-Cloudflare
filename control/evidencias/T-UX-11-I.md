# Evidencia — T-UX-11-I · Integración de Carnets y credenciales QR (ST-11)

**Estado:** REVIEW (integración técnica y verificación independiente de seguridad en **PASS**; pendiente únicamente valoración visual del propietario sobre `/workspace` → `Estudiantes` → `Carnets y credenciales` — sin compuerta de teclado manual ni pruebas de frontend por instrucción permanente del propietario).

## Entregables implementados
- **Motor QR y almacenamiento PDF privado real (cero dependencias externas):**
  - `src/server/credentials/qr_matrix.ts` — codificador ISO/IEC 18004 QR Versión 5-M (`37×37`) para tokens opacos de 256 bits.
  - `src/server/credentials/card_pdf_storage.ts` — generador PDF 1.4 imprimible en proporción CR-80 (carnet individual y hoja A4 de lotes por sección), escritura atómica exclusiva (`randomUUID` + `flag: 'wx'` + `mode: 0o600`), validación estricta de UUID, defensa contra symlinks/path traversal (`lstat` + `realpath`) y verificación SHA-256 en tiempo constante (`timingSafeEqual`).
- **Servicio de dominio endurecido:**
  - `src/server/credentials/credential_service.ts` — consulta de padrón/credenciales/lotes (`listCredentials`), resolución de artefactos PDF (`getCardByCredentialId`, `getBatchArtifact`), auditoría posterior a verificación PDF (`recordCardDownloadAudit`, `recordBatchDownloadAudit`), revalidación `ADMIN` + cuenta activa dentro de transacción (`assertAdminInTx` con `FOR SHARE`), control de propiedad y versión optimista (`expectedVersion` + `FOR UPDATE`) en reposición y revocación, y conteo de omitidos (`omittedCount`) en lotes parciales.
- **Límite HTTP autenticado y rutas Next.js:**
  - `src/server/credentials/credential_http.ts` — 7 controladores con CSRF (`requireJsonOrigin`), sesión + MFA, autorización `ADMIN` activa, validación estricta Zod (motivo auditable ≥ 10 caracteres), reservación atómica de `Idempotency-Key` (`PENDING` → `COMPLETED` en `app.idempotency_records`), cero filtración de token/hash/rutas internas y cabeceras privadas de descarga PDF (`Content-Type: application/pdf`, `Content-Disposition: attachment`, `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff`).
  - Rutas: `src/app/api/v1/credentials/route.ts`, `issue/route.ts`, `batches/route.ts`, `batches/[id]/pdf/route.ts`, `[id]/card/route.ts`, `[id]/reissue/route.ts`, `[id]/revoke/route.ts`.
- **Integración fiel de ST-11 Revisión 02 en `/workspace`:**
  - `public/workspace/credentials.js`, `public/workspace/credentials.css`, `public/workspace/index.html`, `public/workspace/workspace.js` (tercera pestaña `Carnets y credenciales` bajo `Estudiantes`, carnet PVC CR-80 horizontal interactivo con escudo MPB, ondas Guilloché, área óptica QR, foto privada validada, modal `Ampliar`, cero textos meta y cobertura de todos los estados obligatorios).
- **Higiene de repositorio:** `.gitignore` actualizado con `.private-storage/`.

## Verificaciones ejecutadas (solo backend y sintaxis; cero pruebas de frontend)
- **Pruebas nuevas de backend (`tests/unit/credential-http.test.ts`):** **6/6 PASS** (codificación QR 37×37, generación PDF 1.4 + SHA-256 + bloqueo cross-tenant/traversal, listado sanitizado, emisión sin filtración de token/ruta + CSRF + `Idempotency-Key`, revocación/reposición con motivo ≥ 10 + `credentialId` + `expectedVersion` + `409`, lotes + descarga PDF con auditoría posterior a verificación).
- **Regresión y PostgreSQL real (`qr-cred-01.test.ts` 6/6, `qr-cred-02.test.ts` 7/7 incluyendo caso nuevo ST-11 en PostgreSQL real, `qr-cred-03.test.ts` 8/8):** **21/21 PASS** (total **27/27 PASS** en 3.64 s).
- **Tipado y sintaxis estática:** `npm run typecheck` **PASS**, `node --check public/workspace/credentials.js` **PASS**, `node --check public/workspace/workspace.js` **PASS**.
- **Verificación independiente de seguridad (rol `verify`):** primera pasada detectó 7 hallazgos (propiedad/versión en `/reissue`, reservación atómica `PENDING` de idempotencia, endurecimiento symlink/`wx` en PDF, revalidación `ADMIN` en transacción, orden de auditoría tras verificar PDF, consistencia de versión impresa, guardas cliente `403`/`busy`/snapshot); todos corregidos y reverificados en **PASS** (`S1-S4 PASS`).
- **Pruebas de frontend, teclado manual y capturas automáticas:** **no ejecutadas** por instrucción permanente del propietario.

## Riesgo y próxima acción
- `Risk: item 2 (autenticación, autorización ADMIN/MFA, tokens QR opacos, idempotencia y descarga de PDF privados — mitigado con verificación independiente PASS)`.
- Pendiente únicamente revisión y aprobación visual del propietario en `/workspace` → `Estudiantes` → `Carnets y credenciales` para marcar `T-UX-11-I` como `DONE`.
