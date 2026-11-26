# Evidencia — T-UX-11-D · Diseño de Carnets y credenciales (ST-11)

**Estado:** DONE (Revisión 02 interactiva PVC CR-80 aprobada explícitamente por el propietario el 2026-11-24: «integralo», tras retirar los textos meta «Mueve el cursor…» y «carnet 3D»).

## Entregables preparados
- Prototipo local de revisión 02: [`public/design/st-11/index.html`](../../public/design/st-11/index.html), [`styles.css`](../../public/design/st-11/styles.css), [`prototype.js`](../../public/design/st-11/prototype.js).
- Servidor local activo: `http://127.0.0.1:47838/design/st-11/index.html?revision=02`
- Brief de revisión 02: [`design/ST-11/revision-02.md`](../../design/ST-11/revision-02.md).
- Brief de revisión 01: [`design/ST-11/revision-01.md`](../../design/ST-11/revision-01.md).
- Seguimiento ODD: [`odd/tasks/st-11-carnets.md`](../../odd/tasks/st-11-carnets.md).
- Brief histórico retirado por `DEC-20`: `prompts/stitch/ST-11.md` ([ADR-17](../../docs/adr/ADR-17.md)).

## Comprobaciones realizadas
- **Mejora interactiva y visual (Revisión 02):** Implementación de tarjeta física PVC horizontal en estándar CR-80 con perspectiva 3D, inclinación dinámica al cursor (`tilt`), reflejo especular holográfico/perlado, patrón Guilloché en SVG, escudo escolar MPB en esmalte y oro, mira de escaneo óptico en verde esmeralda con haz láser animado, indicadores de doble validez (Puerta y Aula), sello `REVOCADO` diagonal en carnet anulado, y modal de inspección ampliada a gran tamaño.
- **Alineado al modelo real de backend:** `src/server/credentials/credential_service.ts` (`PENDING`, `ACTIVE`, `REVOKED`, versión, artefacto PDF con checksum, lotes por sección `missing` vs `forceReissue`, reposición y revocación con motivo >= 10 caracteres).
- **Verificación técnica sin pruebas de frontend:** Verificación de sintaxis JS pura (`node --check public/design/st-11/prototype.js` PASS), marco institucional de 5 secciones con subvista bajo `Estudiantes`, sin nombres reales ni inventados de menores, sin controles de demo visibles, y cobertura completa de estados del ciclo de vida (`activa`, `pending`, `pdf-fallido`, `revocada`, `sin-foto`, `lote-parcial`, `conflicto`, `sin-conexion`, `servidor`, `sesion-vencida`, `sin-permiso`).
- **Pruebas de frontend, teclado manual y capturas automáticas:** **no ejecutadas** por directiva estricta y permanente del propietario.

## Próxima acción
- `T-UX-11-D` cerrada (`DONE`). Próxima tarea elegible y autorizada: `T-UX-11-I` (integración en `/workspace` y rutas autenticadas `/api/v1/credentials/*` con pruebas únicamente de backend).
