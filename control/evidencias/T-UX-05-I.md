# Evidencia — T-UX-05-I · Estudiantes y fotografía

Estado: **DONE**. La integración conserva la revisión aprobada por el propietario con «APRBADO IMPLEMENTALO»; el propietario aprobó visualmente la pantalla integrada el 2026-11-23 y ordenó cerrarla sin comprobación manual de teclado real. T-UX-05-D se cerró en `ee7d7a6`.

## Alcance

El administrador consulta estudiantes reales, busca por nombre/código y DNI, filtra por estado y turno, y puede crear, editar, cargar fotografía y desactivar con motivo. La búsqueda por turno usa la matrícula vigente en el día del servidor; DNI sigue siendo opcional. Se conserva la navegación independiente del apoderado.

Las escrituras revalidan sesión, MFA y rol dentro de la transacción, usan clave de idempotencia y controlan versiones. La foto se decodifica y recodifica, se eliminan metadatos y se genera una miniatura; su lectura requiere sesión y acceso autorizado. La desactivación revoca credenciales y evita que una emisión concurrente vuelva a activarlas.

## Pruebas de implementación

- Cliente y navegación: `node node_modules/vitest/vitest.mjs run tests/unit/students-client.test.ts tests/unit/workspace.test.ts`: 27 aprobadas. La prueba puntual de límites de campos se añadió y pasó por separado: 1 aprobada, 9 filtradas. Primero se observó RED para el módulo y los límites nuevos.
- Servidor: `npx vitest run tests/unit/student-http.test.ts tests/unit/student-service.test.ts`: 8 aprobadas. Se observó RED para los casos nuevos antes de implementarlos.
- Regresiones de estudiantes y transacciones: `npx vitest run tests/integration/student-transaction.test.ts tests/integration/student-stu-01.test.ts tests/integration/student-stu-02.test.ts`: 3 casos transaccionales y 18 de estudiantes aprobados. Un primer intento transaccional falló por un tipo en el fixture y se corrigió.
- Credenciales: `npx vitest run tests/integration/student-transaction.test.ts tests/integration/qr-cred-01.test.ts`: 3 transaccionales y 6 de credenciales aprobadas. La carrera de desactivación se reprodujo en RED antes de corregirla.
- Filtro: `npx vitest run tests/integration/student-transaction.test.ts -t 'filters DNI'`: 1 aprobada. Se usó PostgreSQL con datos sintéticos.
- Reejecución puntual justificada tras el ajuste final de limpieza: `node node_modules/vitest/vitest.mjs run tests/integration/qr-cred-01.test.ts -t "does not reactivate"`: 1 aprobada, 5 filtradas. La verificación independiente también corrió ese caso tras el cambio.
- `npm run typecheck`: correcto después de corregir un tipo de `sharp` detectado en la primera ejecución. Los arranques iniciales de algunas pruebas en el aislamiento fallaron por `spawn EPERM`; las ejecuciones autorizadas posteriores funcionaron.

## Verificación independiente y límites

La verificación independiente ejecutó dos sondas temporales: una cruzó cliente y manejador multipart con bytes sintéticos, idempotencia y entrega privada de fotos; la otra comprobó filtros DNI/turno, matrículas transferidas vigentes, futuras y turnos desconocidos en PostgreSQL. Ambas pasaron. La revisión de permisos, revalidación, navegación y concurrencia no encontró bloqueos causados por el cambio. No se abrió navegador ni se generaron capturas; la fidelidad visual y la operación con teclado real siguen pendientes de revisión del propietario.

El contrato OpenAPI anterior admite límites más amplios que el DTO y almacenamiento vigentes: nombres 150 frente a 100, tipo de documento 30 frente a 20 y código mínimo 1 frente a 3. La interfaz respeta los límites reales; no se modificó esa compatibilidad previa sin decisión de alcance. La lectura estructural de OpenAPI se hizo sin parser YAML porque no estaba instalado. No se ejecutó suite global.

Riesgo: elementos 1–5 (datos, permisos, contratos compartidos, concurrencia y declaración explícita de dependencia). RDD está desactivado globalmente; la evaluación automática no pudo clasificar el árbol completo por archivos no rastreados preexistentes, por lo que se trató como alto y se realizó la verificación independiente. Próxima acción: revisión visual del propietario de la implementación integrada; no iniciar otra tarea mientras permanezca en REVIEW.

2026-11-23 — El propietario aprobó la pantalla integrada («auebo pantalla 5») y posteriormente ordenó su cierre («1 cierralo, eso de pruebas de teclado ya no debe haber para mas adelante»). Se cierra T-UX-05-I como DONE por su instrucción explícita; no se ejecutó comprobación manual con teclado real.
