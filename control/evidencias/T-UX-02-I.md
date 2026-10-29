# T-UX-02-I — Invitación, recuperación y MFA integrados

## Alcance y estado — 2026-10-28

**REVIEW.** «okey adelante» retoma ST-02 después del cierre secuencial de T-UX-02-D (`4dee754`, evidencia `6f46465`). Referencia: [revisión 01 aprobada](../../design/ST-02/revision-01.md), aceptación literal del propietario del 2026-10-27. [Especificación y log](../../odd/tasks/st-02-acceso-verificado.md), S5–S8. Esta entrega no declara validación visual del producto ni envío de correo.

`/access?flow=invitation|recovery|reset|setup|mfa` conserva la composición aprobada de escritorio, sin selector de revisión ni estados ficticios. Login enlaza recuperación, invitación y primer enrolamiento. Las vistas de invitación/nueva contraseña consumen un token válido proporcionado por el canal institucional; el formato de enlace es `/access?flow=invitation#token=<token>` o `flow=reset`, con un marcador como ejemplo, nunca un token real. El fragmento se elimina antes de iniciar operaciones y no se aceptan tokens desde la query. No se almacena en navegador ni se incorpora a URLs de API. Formularios con método POST como respaldo; el cliente envía JSON al contrato real, limpia contraseñas/códigos y bloquea duplicados/carga.

## Contratos y garantías

- POST `/api/v1/invitations/accept` y `/api/v1/auth/recovery/complete`: DTO estricto, origen propio, JSON acotado a 4 KB, límite de intentos y Ack real. Verificación y consumo del token bloqueado dentro de una única transacción, con auditoría. Recuperación conserva el MFA e incrementa epoch.
- POST `/api/v1/auth/mfa/setup`: sesión canónica, mismo origen, cuerpo vacío o `{}` según contrato, límites por cuenta. Setup/verificación toman primero lock de cuenta; setup rechaza epoch revocado y cuenta ya enrolada. Verificación prioriza el secreto vigente sobre cualquier pendiente y no lo sustituye.
- Se conserva POST `/api/v1/auth/mfa/verify`: solo tras Ack y consulta canónica se entra al espacio de trabajo. Un código incorrecto permite reintentar cuando la sesión sigue vigente; sesión terminada bloquea el formulario. Secretos temporales se limpian al vencer, confirmar o abandonar la página.
- POST `/api/v1/auth/recovery`: responde 503 mientras no exista un adaptador que acepte duraderamente la solicitud en una cola de correo institucional. No genera tokens, consulta existencia de cuenta ni afirma envío en ese estado. El punto de integración de cola responde un Ack genérico únicamente después de aceptación real; ningún token, accountId o version internos se serializa. No se eligió proveedor ni configuraron credenciales.
- Respuestas privadas `no-store`, correlación y errores públicos sin detalles SQL/tokens; documento con CSP, política de referencia y recursos locales. El contrato OpenAPI existente no declara Idempotency-Key en estas cuatro operaciones; se conserva su interfaz y las garantías de consumo único, sin añadir cabeceras obligatorias.

## Evidencia observada

Entorno local Windows, Node/Vitest y PostgreSQL real, solo fixtures sintéticos. Sin datos de menores. RED antes de corregir: cuatro regresiones reproducen doble aceptación/recuperación concurrente, setup con epoch revocado y setup sobre MFA ya enrolado. Los nuevos módulos HTTP/cliente no existían; sus pruebas fallaron por esa ausencia. Caso de setup sin cuerpo observado 403 antes de corregir y 200 después.

- `npm test -- tests/integration/auth-access-st02.test.ts tests/unit/access-http.test.ts tests/unit/access-client.test.ts tests/unit/auth-http.test.ts tests/unit/auth-mfa-http.test.ts tests/unit/independent-mfa.test.ts tests/unit/login.test.ts tests/unit/login-feedback.test.ts`: **50/50 PASS**, 8 archivos, 2,43 s del runner.
- `npm run typecheck`: PASS; repetido después de incorporar las regresiones del verificador, PASS.
- Verificador independiente en copia temporal basada en `6f46465` con los archivos de esta unidad: comando anterior más `tests/integration/auth-iam-02.test.ts` y `tests/integration/auth-iam-04.test.ts`, **67/67 PASS**, 10 archivos, 5,69 s. Probes de recursos/límites y hash de datos inalterado tras recuperación rechazada: **3/3 PASS**.
- Probe DOM independiente: 2 PASS/1 FAIL; código inválido confundido con sesión terminada. Una corrección acotada distingue los casos mediante GET `/api/v1/me`. Probes incorporados a `tests/unit/access-dom.test.ts` y `tests/integration/access-boundaries-st02.test.ts`.
- `npm test -- tests/unit/access-dom.test.ts tests/unit/access-client.test.ts tests/integration/access-boundaries-st02.test.ts`: **14/14 PASS**, 3 archivos, 2,57 s. Recheck independiente limitado: `npm test -- tests/unit/access-dom.test.ts -t "wrong MFA code|genuinely expired session"`, **4 PASS / 2 omitidas intencionalmente por filtro**, salida 0, 1,00 s; bloqueo resuelto.
- `node --check public/access/access.js` y `git diff --check`: correctos. RDD observado OFF global; sin review nativo ni cambio de preferencia.

Sin navegador, capturas, revisión móvil, build, suite global ni suite que levante servidor HTTP. Los probes VM comprueban comportamiento, no acreditan fidelidad visual. No se enviaron correos, ejecutaron operaciones externas, publicaron cambios ni desplegó el sistema.

## Archivos y reversión

**Commit:** `60a48c9` — `feat(auth): integrate approved ST-02 access flows`; 1346 inserciones y 223 eliminaciones. Comprobación final del índice `git diff --cached --check` correcta.

Código: `src/server/auth/access_http.ts`, cambios acotados en `auth_http.ts`/`auth_service.ts`; cuatro rutas nuevas de identidad y `src/app/access/route.ts`; `public/access/{index.html,access.css,access.js}` y enlaces de `public/login/index.html`. Pruebas: tres archivos unitarios de acceso/DOM y dos integraciones ST-02. Backlog, brief, registro visual, estado y log mantienen el mismo ID de tarea.

La unidad no cambia formatos persistidos ni requiere migraciones. Su reversión retira rutas/página/enlaces de ST-02 y restaura los métodos de identidad afectados; no revierte datos. Restaurar los métodos antiguos reintroduciría los defectos de consumo único/MFA documentados, por lo que no debe conservarse ninguna ruta nueva sobre esos métodos antiguos.

## Continuación exacta

Mantener **T-UX-02-I REVIEW**. Faltan revisión expresa del propietario de la implementación de escritorio y resolver proveedor/cola de entrega de identidad. No se declara aceptación completa de RF-IAM-02 mientras el correo siga indisponible. Móvil continúa postergado; T-UX-01-I conserva su validación final de escritorio. No iniciar otro ID antes de resolver esta aceptación. Sin push, PR o despliegue autorizados.

**Risk: items 2, 3 y 4** — autenticación/secretos MFA, servicio de identidad compartido y consumo concurrente de tokens.
