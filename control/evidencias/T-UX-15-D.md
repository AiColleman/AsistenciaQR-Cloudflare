# Evidencia — T-UX-15-D · Diseño de Asistencia en aula unificada (ST-15 · DEC-20 + DEC-21)

**Estado:** DONE (Revisión 02 aprobada explícitamente por el propietario el 2026-11-25: «LO APRUEBO IMPLEMENTALO»).

## Entregables aprobados
- Prototipo local: [`public/design/st-15/index.html`](../../public/design/st-15/index.html), [`styles.css`](../../public/design/st-15/styles.css), [`prototype.js`](../../public/design/st-15/prototype.js).
- Brief de revisión 02 (aprobado): [`design/ST-15/revision-02.md`](../../design/ST-15/revision-02.md) (y antecedente [`revision-01.md`](../../design/ST-15/revision-01.md)).
- Decisión arquitectónica registrada: [`docs/adr/ADR-18.md`](../../docs/adr/ADR-18.md) (`DEC-21`), [`docs/adr/00_indice.md`](../../docs/adr/00_indice.md), [`control/decisiones_y_configuracion.md`](../../control/decisiones_y_configuracion.md) y Engram (`#1180`).
- Seguimiento ODD: [`odd/tasks/st-15-aula-unificada.md`](../../odd/tasks/st-15-aula-unificada.md).

## Alcance cubierto (consolidación DEC-20: ST-15..ST-19 + DEC-21 separación por rol)
- **Vista Docente (Tiempo 1 + Tiempo 2):** menú exclusivo de docente, pizarra gradual diaria (secciones disponibles arriba con Tutoría sugerida primero; secciones en curso/finalizadas abajo en gris bloqueadas con responsable), candado de confirmación explícita al iniciar, límite estricto de 1 lista abierta a la vez por docente (modo foco al iniciar), escape inmediato «Cancelar apertura (me equivoqué de sección)» mientras haya 0 registros confirmados, padrón vivo con QR/manual y ficha congelada 30 s sin tardanza ni falta (`DEC-17`/`DEC-18`), rectificación en abierto y cierre versionado con «No registrado».
- **Vista Administrador (Torre de control en tiempo real):** menú administrativo completo, interruptor de canal `DEC-20` (*Módulo de aula*), 4 KPIs en vivo, tabla en tiempo real con docente activo, barra de progreso y alerta >45 min, inspección en vivo sin interrumpir, destrabe/toma de control con motivo auditable, apertura de emergencia y reapertura auditada.
- Comprobación ejecutada: `node --check public/design/st-15/prototype.js` — PASS. Pruebas de frontend y navegador automático **no ejecutadas** por instrucción permanente del propietario.

## Próxima acción
- Ejecutar **`T-UX-15-I`** (integración backend `/api/v1/classroom/*` con `DEC-18`/`DEC-20`/`DEC-21` + vistas Docente y Monitor Admin reales en `/workspace`).
