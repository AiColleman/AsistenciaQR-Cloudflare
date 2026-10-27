# T-UX-01-I — Acceso web conectado a identidad real

## Integración de avisos aprobados — revisión 08, 2026-10-20

Commit de unidad: `762f7d567fac82af8fcac05a30153932ef05f9da`, `feat(auth): integrate approved sign-in feedback states`.

Autorización: «esta bien implemntalo»; [referencia aprobada](../../design/ST-01/revision-08.md). El acceso real coloca los avisos encima de los campos, con icono, título y superficie diferenciada. Carga responde a la petición pendiente; bloqueo utiliza Retry-After real y vuelve a habilitar el envío, sin cuenta regresiva inventada. Se conservan respuesta genérica de credenciales/cuenta inactiva, borrado de contraseña, sesión, MFA y recuperación de errores; no se llevan controles de revisión al acceso real.

RED observado antes del cambio; GREEN de `login.test.ts`, `login-feedback.test.ts` y `auth-http.test.ts`: **20/20 PASS**, 288 ms de tests, runner 2,29 s. Typecheck sin emisión incremental PASS. Verificación independiente en copia temporal contra `e9bd2fa`: candidato 20/20, base 12/12 y 14 grupos de escenarios PASS, sin bloqueos nuevos. Tres escenarios útiles se incorporaron como regresiones; comprobación final del padre 23/23 PASS (runner 1,13 s), typecheck PASS. Sin build/suite global. Risk: items 2 y 4 por presentación de identidad y temporización de reintento. La aceptación global sigue REVIEW por contexto/MFA.

Estado: **REVIEW**. Composición aprobada: [ST-01 revisión 06](../../design/ST-01/revision-06.md), commit D `e40932a`; avisos aprobados e integrados: [revisión 08](../../design/ST-01/revision-08.md). Actualización posterior: contexto ST-00 y verificación de código MFA para cuentas enroladas ya integrados; validación final del acceso en escritorio pendiente. Recuperación, activación y enrolamiento corresponden a ST-02.

## Comportamiento implementado

- `/login` conserva la composición, recursos, entrada al cargar y carnet aprobados. Los accesos de la landing dirigen a esa ruta.
- `POST /api/v1/auth/login`, `GET /api/v1/me` y `POST /api/v1/auth/logout` adaptan AuthService LOCAL existente y los DTO de OpenAPI.
- Solo respuesta real y SessionView válido producen estado de sesión. Se muestran roles verificados, nunca se elige uno arbitrariamente ni se navega a un dashboard inexistente. MFA pendiente no se anuncia como acceso administrativo completo.
- Cookie `school_session` HttpOnly/SameSite=Lax, Secure en producción; token y secreto fuera del cuerpo JSON/almacenamiento del cliente. Origen y JSON obligatorios en POST; payload acotado a 4 KiB, esquema estricto y errores públicos seguros.
- Límite distribuido: 10 intentos por identidad en ventana de 15 minutos, contado atómicamente en PostgreSQL. Clave HMAC sin correo/contraseña en la tabla; ventanas expiradas se limpian en lotes acotados. No bloqueo por IP compartida. Respuesta 429 con Retry-After real.
- El campo de contraseña se limpia al enviar; carga termina cuando llega la respuesta. Cierre de sesión exige revocación real y posterior estado anónimo. Recuperación/activación muestran disponibilidad pendiente, sin envíos ni temporizadores ficticios.
- Se completó el trabajo de contraseña sintética que el servicio ya documentaba para cuentas desconocidas, evitando el rechazo inmediato sin scrypt.

## Verificación observada

RED inicial: módulos HTTP/cliente ausentes; 3 tests fallidos y suite HTTP sin cargar. RED de cuenta desconocida: verifyPassword no era llamado. GREEN posterior: `node node_modules/vitest/vitest.mjs run tests/unit/login.test.ts tests/unit/auth-http.test.ts tests/unit/landing.test.ts`, **18 PASS**, 175 ms de tests, runner 1,41 s.

`npm run typecheck`: primer intento detectó tipado de fixtures de cabeceras; corregido y última ejecución exitosa. `tests/integration/auth-iam-01.test.ts`: primer intento EACCES por sandbox; reintento con acceso local autorizado, **10 PASS**, 1,74 s de tests. `tests/integration/auth-http-db.test.ts`: **2 PASS**, 602 ms, runner 1,36 s; sesión real, cookie, revocación, 20 intentos concurrentes y reapertura de ventana expirada.

Migración local aplicada: únicamente `043_auth_login_limits`; estado previo 001–042 aplicado. Generada una clave de sesión aleatoria local en `.env.local`, ya ignorado por Git, sin sobrescribir configuración previa ni imprimir/guardar su valor. Ninguna cuenta de uso real fue creada; las verificaciones usan fixtures sintéticos.

Verificador independiente `st01_security_verify`, baseline `e40932a`, copia aislada en directorio temporal: **18 tests unitarios/landing PASS**, **12 tests PostgreSQL PASS**, `npm run typecheck` PASS y **3 probes adicionales PASS**. Comprobó invariancia del hash de cuenta/epoch/límites después de rechazar origen, JSON o campos extra; sesiones MFA pendientes rechazadas por ambas entradas de auditoría antes de SQL; respuestas `/me` tardías no reemplazan un envío posterior. Ningún bloqueo causado por el cambio fue reproducido. El permiso OWNER de recuperación de operaciones conserva su comportamiento del baseline y no se confundió con ADMIN_MFA.

Corrección acotada posterior: limpiar contraseña restablece también visibilidad y estado accesible del botón. RED observado con `type=text`; GREEN de las 18 pruebas enfocadas. Recheck independiente: `tests/unit/login.test.ts`, **4 PASS**, sin bloqueos nuevos. No se repitieron DB/typecheck por este cambio exclusivo de presentación. Comprobación final del padre: la misma prueba enfocada, **4 PASS**, 34 ms de tests, runner 1,03 s.

Sin build, suite HTTP de servidor completo, suite global, navegador ni capturas. La calidad visual/responsive integrada no fue inspeccionada automáticamente, conforme a la instrucción del propietario. RDD desactivado; no se inició revisión nativa.

## Configuración y aceptación pendiente

En otra instalación ejecutar `npm run db:migrate` y configurar `SESSION_SECRET` privado de al menos 32 caracteres aleatorios; producción rechaza el secreto de desarrollo conocido. No publicar la clave ni incorporarla al cliente. El backend requiere PostgreSQL disponible; si falta configuración/dependencia, devuelve 503 seguro.

Al cierre de la integración inicial, T-UX-01-I permanecía REVIEW por el destino de contexto y la verificación MFA, implementados después según la actualización siguiente. Las referencias de recuperación/activación no completan ST-02. La aprobación visual no cubre funcionalidades ausentes. La sesión mostrada se revalida al cargar y cerrar; todavía no hay refresco periódico mientras permanece abierta, aunque las API revalidan autorización. Commit de integración `fcf6062` (`feat(auth): integrate approved sign-in with secure web sessions`), 18 archivos, 1.501 inserciones y 13 eliminaciones; sin push, PR o despliegue.

Rollback: retirar rutas/activos de login y adaptador HTTP, devolver enlaces de acceso de landing y revertir exclusivamente migración 043 mediante el migrador después de retirar el código consumidor. No revertir el diseño aprobado ni sus preferencias. Risk: items 1, 2 y 4 (tabla de límites, sesión/credenciales y conteo concurrente).

## Conciliación de avances posteriores — 2026-10-27

El propietario solicita actualizar lo que ya está hecho. El destino real `/workspace`, con identidad y contexto autorizados, se integró en `e14afce`. La verificación de código MFA para cuentas ya enroladas se integró en `0fc4cc2`; en la demo administrativa se comprobó por HTTP el rechazo sin MFA, la verificación correcta y el rechazo de reutilización del código. También se comprobaron login/contexto/logout para cuatro roles sintéticos. La evidencia técnica completa y sus pruebas están en [T-UX-00-I](T-UX-00-I.md). No se ha acreditado aquí una validación final completa del acceso integrado en escritorio, por lo que T-UX-01-I conserva REVIEW. Activación, recuperación y configuración/enrolamiento de MFA siguen en ST-02; móvil queda postergado por el propietario. Esta conciliación es documental: no modifica código ni ejecuta nuevas pruebas.
