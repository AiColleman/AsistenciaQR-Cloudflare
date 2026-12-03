# ST-11 · Exportación de carnets para imprenta

Extensión de `T-UX-11-I` en `feature/fundacion-v3` (`7e1df2f` de partida).
Unidad única local con Vitest focalizado de credenciales y chequeo de tipos. Entrega por unidad, `exception-ok` para el diff local sin PR.

## Specs

1. **S1.** «recien estamos en pruebas por eso integralo». Integrar «Descargar para imprenta» junto a la descarga del lote. Un PDF por sección y una página CR‑80 horizontal de 85,60 × 53,98 mm por estudiante.
2. **S2.** Propuesta aceptada «Los nombres largos deben salir completos y cada página debe llevar el QR vigente». Incluir credenciales ya emitidas, leer sus artefactos privados verificados y respetar las reposiciones posteriores. Un lote incompleto debe indicar qué corregir antes de imprimir.
3. **S3.** Propuesta aceptada «Hoy el sistema arma el lote en A4, con 8 carnets por hoja». Continuar ofreciendo esa descarga. La descarga para imprenta conserva el acceso de Dirección y registra la descarga exitosa.

## Tasks

- [ ] T-UX-11-I (extensión) · S1–S3 · Implementación inline verificada. Commit local pendiente.

## Log

- L1 · «recien estamos en pruebas por eso integralo».
- El mapeo de la unidad confirmó que el carnet individual antiguo permite reutilizar los módulos vectoriales verificados sin manipular el token. El lote conserva su membresía y elige la credencial activa para cada miembro al descargar. El presupuesto prevé una unidad local de unas 400 líneas, incluida verificación y documentación.
- RED: las dos pruebas nuevas recibieron HTTP 422 para `format=pvc` antes de la integración.
- GREEN: `tests/unit/credential-http.test.ts` pasó 8 pruebas (dos nuevas y seis regresiones). Pasaron `tsc --noEmit --incremental false`, la sintaxis del script de credenciales y `git diff --check`.
- Verificación independiente PASS en S1–S3. Un escenario sintético en temporal confirmó PDF individual y A4 idénticos a `7e1df2f`, exportación CR-80 a partir de PDFs de esa versión, bloqueo de lecturas ajenas o con checksum incorrecto y archivos de origen intactos.
- La prueba física en PVC queda pendiente dentro de la simulación. El generador comparte la tipografía Latin-1 de los PDFs existentes.
