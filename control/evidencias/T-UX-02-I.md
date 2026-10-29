# T-UX-02-I — Invitación, recuperación y MFA integrados

## Alcance y estado — 2026-10-28

**REVIEW.** Pantallas y SMTP de recuperación implementados/verificados localmente. Pendientes: aceptación visual de escritorio y configuración SMTP real autorizada. «okey adelante» retomó ST-02 tras T-UX-02-D (`4dee754`, evidencia `6f46465`); «pues terminalo» amplió la misma tarea al envío. Referencia: [revisión 01 aprobada](../../design/ST-02/revision-01.md), aprobación del 2026-10-27. [Especificación y log](../../odd/tasks/st-02-acceso-verificado.md), S5–S9. No se declara revisión visual ni entrega externa.

`/access?flow=invitation|recovery|reset|setup|mfa` conserva la composición aprobada de escritorio, sin selector de revisión ni estados ficticios. Login enlaza recuperación, invitación y primer enrolamiento. Las vistas de invitación/nueva contraseña consumen un token válido proporcionado por el canal institucional; el formato de enlace es `/access?flow=invitation#token=<token>` o `flow=reset`, con un marcador como ejemplo, nunca un token real. El fragmento se elimina antes de iniciar operaciones y no se aceptan tokens desde la query. No se almacena en navegador ni se incorpora a URLs de API. Formularios con método POST como respaldo; el cliente envía JSON al contrato real, limpia contraseñas/códigos y bloquea duplicados/carga.

## Contratos y garantías

- POST `/api/v1/invitations/accept` y `/api/v1/auth/recovery/complete`: DTO estricto, origen propio, JSON acotado a 4 KB, límite de intentos y Ack real. Verificación y consumo del token bloqueado dentro de una única transacción, con auditoría. Recuperación conserva el MFA e incrementa epoch.
- POST `/api/v1/auth/mfa/setup`: sesión canónica, mismo origen, cuerpo vacío o `{}` según contrato, límites por cuenta. Setup/verificación toman primero lock de cuenta; setup rechaza epoch revocado y cuenta ya enrolada. Verificación prioriza el secreto vigente sobre cualquier pendiente y no lo sustituye.
- Se conserva POST `/api/v1/auth/mfa/verify`: solo tras Ack y consulta canónica se entra al espacio de trabajo. Un código incorrecto permite reintentar cuando la sesión sigue vigente; sesión terminada bloquea el formulario. Secretos temporales se limpian al vencer, confirmar o abandonar la página.
- POST `/api/v1/auth/recovery`: adaptador SMTP/cola implementado. Configuración válida permite persistir la solicitud cifrada y responder 202 genérico sin consultar la cuenta; el worker prepara y envía después. Configuración ausente o persistencia fallida conserva 503. Ningún token, accountId o version interno se serializa. No se eligió servicio de pago ni configuraron credenciales reales.
- Respuestas privadas `no-store`, correlación y errores públicos sin detalles SQL/tokens; documento con CSP, política de referencia y recursos locales. El contrato OpenAPI existente no declara Idempotency-Key en estas cuatro operaciones; se conserva su interfaz y las garantías de consumo único, sin añadir cabeceras obligatorias.

## Evidencia observada

Entorno local Windows, Node/Vitest y PostgreSQL real, solo fixtures sintéticos. Sin datos de menores. RED antes de corregir: cuatro regresiones reproducen doble aceptación/recuperación concurrente, setup con epoch revocado y setup sobre MFA ya enrolado. Los nuevos módulos HTTP/cliente no existían; sus pruebas fallaron por esa ausencia. Caso de setup sin cuerpo observado 403 antes de corregir y 200 después.

- `npm test -- tests/integration/auth-access-st02.test.ts tests/unit/access-http.test.ts tests/unit/access-client.test.ts tests/unit/auth-http.test.ts tests/unit/auth-mfa-http.test.ts tests/unit/independent-mfa.test.ts tests/unit/login.test.ts tests/unit/login-feedback.test.ts`: **50/50 PASS**, 8 archivos, 2,43 s del runner.
- `npm run typecheck`: PASS; repetido después de incorporar las regresiones del verificador, PASS.
- Verificador independiente en copia temporal basada en `6f46465` con los archivos de esta unidad: comando anterior más `tests/integration/auth-iam-02.test.ts` y `tests/integration/auth-iam-04.test.ts`, **67/67 PASS**, 10 archivos, 5,69 s. Probes de recursos/límites y hash de datos inalterado tras recuperación rechazada: **3/3 PASS**.
- Probe DOM independiente: 2 PASS/1 FAIL; código inválido confundido con sesión terminada. Una corrección acotada distingue los casos mediante GET `/api/v1/me`. Probes incorporados a `tests/unit/access-dom.test.ts` y `tests/integration/access-boundaries-st02.test.ts`.
- `npm test -- tests/unit/access-dom.test.ts tests/unit/access-client.test.ts tests/integration/access-boundaries-st02.test.ts`: **14/14 PASS**, 3 archivos, 2,57 s. Recheck independiente limitado: `npm test -- tests/unit/access-dom.test.ts -t "wrong MFA code|genuinely expired session"`, **4 PASS / 2 omitidas intencionalmente por filtro**, salida 0, 1,00 s; bloqueo resuelto.
- `node --check public/access/access.js` y `git diff --check`: correctos. RDD observado OFF global; sin review nativo ni cambio de preferencia.

Sin navegador, capturas, revisión móvil, build, suite global ni suite que levante servidor HTTP. Los probes VM comprueban comportamiento, no acreditan fidelidad visual. En la entrega inicial de pantallas no se enviaron correos; la continuación indicada debajo comprobó SMTP real de loopback. No se ejecutaron operaciones externas, publicaron cambios ni desplegó el sistema.

## Archivos y reversión

**Commit:** `60a48c9` — `feat(auth): integrate approved ST-02 access flows`; 1346 inserciones y 223 eliminaciones. Comprobación final del índice `git diff --cached --check` correcta.

Código: `src/server/auth/access_http.ts`, cambios acotados en `auth_http.ts`/`auth_service.ts`; cuatro rutas nuevas de identidad y `src/app/access/route.ts`; `public/access/{index.html,access.css,access.js}` y enlaces de `public/login/index.html`. Pruebas: tres archivos unitarios de acceso/DOM y dos integraciones ST-02. Backlog, brief, registro visual, estado y log mantienen el mismo ID de tarea.

La unidad no cambia formatos persistidos ni requiere migraciones. Su reversión retira rutas/página/enlaces de ST-02 y restaura los métodos de identidad afectados; no revierte datos. Restaurar los métodos antiguos reintroduciría los defectos de consumo único/MFA documentados, por lo que no debe conservarse ninguna ruta nueva sobre esos métodos antiguos.

## Continuación exacta

Mantener **T-UX-02-I REVIEW**. Código de SMTP/cola completo y probado localmente. Faltan revisión expresa de escritorio y datos/autorización de configuración SMTP real para comprobar entrega externa; [guía](../../docs/24_correo_de_identidad.md). Instrucción posterior «lo hay que dear para despues, que sigue»: creación de cuenta y activación SMTP postergadas; se puede proponer T-UX-03-D como diseño independiente, sin declararlo iniciado ni presumir aprobación visual de ST-02. Móvil postergado; T-UX-01-I conserva su validación final de escritorio. Sin push, PR o despliegue autorizados.

**Risk: items 2, 3 y 4** — autenticación/secretos MFA, servicio de identidad compartido y consumo concurrente de tokens.

## Continuación de correo — implementación cerrada, 2026-10-28

Nodemailer 10.2.1, migración 044 aplicada solo en PostgreSQL de loopback, cola AES-256-GCM con clave dedicada y AAD, claims/fencing/leases, limpieza terminal y preparación atómica de token/hash/auditoría/payload. SMTP se ejecuta después del commit, con TLS verificado y deadline total de 25 segundos. Reintentos mantienen token, expiración y Message-ID. Worker CLI continuo o `--once`, opciones estrictas y salida saneada. Nuevos módulos `identity_mail_config.ts`, `identity_mail_queue.ts`, `identity_mail_sender.ts`, `tools/identity_mail_worker.ts`, migración 044 y pruebas/guía de operación; valores privados solo en entorno, sin leer `.env` real ni enviar externamente.

Pruebas: primero 10/10 correo/configuración PASS y 33/33 del bloque enfocado PASS. Verificador independiente en copia temporal sobre `fbc148f`: 16/16 PASS y tipos PASS; probes 4 PASS/1 FAIL por limpieza bloqueante. Una corrección acotada añadió limpieza SKIP LOCKED y límites locales de locks/sentencias. El caso CLI de tres procesos excedió los 5000 ms del runner; se separó en tres casos sin aumentar timeouts ni cambiar assertions. Resultado final: **24/24 PASS**, 5 archivos, 8,22 s, más `npm run typecheck` y `git diff --check` PASS.

Recheck independiente limitado: `npm test -- tests/integration/identity-mail-invariants-st02.test.ts -t "claims an unrelated|bounds preparation"`, salida 0, **2 PASS / 3 omitidas por filtro**, 2,99 s. Bloqueo resuelto. Se comprobó recepción SMTP local, uso único del enlace, contraseña nueva válida, sesión previa revocada, MFA conservado, retry/worker reiniciado con mismo token y Message-ID, ciphertext autenticado y rollback de token/auditoría/cola tras fallo. STARTTLS ausente impide AUTH/DATA. CLI real entregó a loopback y solo imprimió conteos.

RDD global OFF. Sin navegador, móvil, build, suite global, credenciales de producción, SMTP externo, push, PR o despliegue. Reversión: retirar rutas de conexión/worker/config y migración nueva únicamente en entorno autorizado; su down elimina cola y requiere decisión explícita si contiene solicitudes. No se ejecutó down ni se cambió formato de datos existentes. **Commit: `848df69` — `feat(auth): deliver recovery mail through durable SMTP queue`**, 709 inserciones y 12 eliminaciones; `git diff --cached --check` correcto.

**Risk: items 1, 2, 3, 4 y 5** — nueva tabla, secretos de identidad, conexión del contrato de recuperación, concurrencia y dependencia/operación SMTP.

## Aprobación de escritorio — 2026-10-29

El propietario indica «ST-02 DALO POR APROBADO PARA CONINUAR CON LA SIGUIENE PANATALLA». La revisión de escritorio queda aprobada. La activación y prueba de SMTP real siguen postergadas por decisión anterior, por lo que T-UX-02-I permanece REVIEW hasta resolver ese pendiente. Se autoriza continuar con T-UX-03-D; móvil continúa postergado.
