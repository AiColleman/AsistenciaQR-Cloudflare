# Evidencia — T-UX-10-D · Diseño de Apoderados y vínculos híbrido (ST-10 · DEC-20 + DEC-23)

**Estado:** DONE (Revisión 01 aprobada explícitamente por el propietario el 2026-11-25: «APRUEBO EL DISEÑO E INTEGRALO AL SISTEMA Y TAMBIEN EL BAKEND»).

## Entregables preparados
- Prototipo local interactivo: [`public/design/st-10/index.html`](../../public/design/st-10/index.html), [`styles.css`](../../public/design/st-10/styles.css), [`prototype.js`](../../public/design/st-10/prototype.js).
- Brief de revisión 01: [`design/ST-10/revision-01.md`](../../design/ST-10/revision-01.md).
- Decisión arquitectónica registrada: [`docs/adr/ADR-20.md`](../../docs/adr/ADR-20.md) (`DEC-23`), [`docs/adr/00_indice.md`](../../docs/adr/00_indice.md) y [`control/decisiones_y_configuracion.md`](../../control/decisiones_y_configuracion.md).
- Seguimiento ODD: [`odd/tasks/st-10-apoderados-hibrido.md`](../../odd/tasks/st-10-apoderados-hibrido.md).

## Alcance cubierto (Modelo Híbrido `DEC-23`)
- **4.ª pestaña dentro de `Estudiantes`:** *Listado y fichas · Padrón de estudiantes · Carnets y credenciales · Apoderados y vínculos*.
- **Volantes QR familiares por salón (estilo ClassDojo):** vista previa imprimible e interactiva de hojas cortables con QR geométrico + código único de un solo uso por estudiante, regeneración individual y descarga por sección.
- **Importación masiva Excel/CSV (`GUARDIANS`):** vista previa de emparejamiento por código/documento del estudiante, agrupación automática de hermanos en una sola cuenta familiar y rechazo seguro de códigos inexistentes sin adivinar por apellido.
- **Cobertura doble + revocación auditada + base Fase 2:** conmutador *Cobertura por estudiante* vs. *Familias y hermanos*, celular `+51` + contacto principal listos para Fase 2 (*1.° Telegram · 2.° PWA Push · futuro WhatsApp*), rótulos sintéticos de menores (`EST-2026-XXXX · Estudiante XXXX`) y revocación inmediata con motivo ≥10 caracteres.

## Comprobaciones realizadas
- `node --check public/design/st-10/prototype.js` — **PASS**.
- Verificación estática de IDs DOM HTML/JS y respuesta HTTP 200 en `http://127.0.0.1:47838/design/st-10/index.html`.
- Pruebas de frontend, builds y apertura automática del navegador **no ejecutadas** por instrucción permanente del propietario.

## Próxima acción
- Esperar revisión y aprobación explícita del propietario sobre `ST-10` Revisión 01 para cerrar `T-UX-10-D` (`DONE`) e iniciar **`T-UX-10-I`**.
