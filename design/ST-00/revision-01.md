# ST-00 — Propuesta 01 de sistema visual y navegación

Revisión pendiente del propietario. Prototipo: [archivo local](../../public/design/st-00/index.html), disponible con `npm run dev` en `/design/st-00/index.html`. Esta entrega corresponde exclusivamente a **T-UX-00-D**; no integra navegación autenticada ni otra pantalla.

## Qué revisar

1. Identidad de la landing aplicada al espacio interno: barra institucional, área de trabajo y contexto visible.
2. Selector de perfil y asignaciones de ejemplo: menú diferente por ámbito, sin confundir tutor con apoderado.
3. Variantes del selector de estado: carga, vacío, error, conexión, sesión expirada, permiso denegado, confirmación y conflicto.

Los controles de revisión pertenecen al prototipo; no se proponen como controles administrativos de producción. Las pantallas de los módulos y el acceso se diseñarán en sus propias tareas. El contenido de cada menú muestra la misma estructura compartida, no una implementación de ese módulo.

## Referencia y prompt

- Base aprobada: `public/landing/index.html`; se conserva sin cambios en esta entrega.
- Prompt original (`prompts/stitch/ST-00.md`, retirado por `DEC-20`), complementado con esta instrucción de ejecución: «Generar una propuesta local aislada ST-00 desde la landing aprobada. Conservar identidad y proponer estructura interna, componentes y variantes por los cuatro roles canónicos. No integrar APIs ni almacenar datos. No abrir navegador ni generar capturas. Presentar la revisión al propietario antes de T-UX-00-I».
- Alcance y autorización: [S1–S5](../../odd/tasks/sistema-visual-v3.md). La propuesta no acredita aprobación de los diseños históricos de Stitch.

## Sistema visual propuesto

| Base | Valor / aplicación |
|---|---|
| Perla | `#E8B49A`, identidad de la landing y acentos cálidos |
| Marfil | `#FFF7F1`, fondo de trabajo |
| Borde | `#D8B3A0`, separación de superficies |
| Tinta | `#2C2320`, texto y bloque de orientación |
| Carmín | `#7A243A`, navegación activa y acción principal |
| Tipografía | Familias Fraunces/Georgia para títulos e Inter/system-ui para controles. Sin descargas de fuentes: se utilizan las disponibles y sus fallbacks locales |
| Ritmo | Base de 8 px, radios de 8/12/16 px, grupos separados por contexto y decisión |
| Componentes | Barra institucional, navegación, breadcrumb, selector de contexto, tabla/variante compacta, botones y estados con texto |

Los tonos de pendiente, confirmación y ausencia son propuestas semánticas; no representan datos reales. Contraste y fidelidad visual no se declaran certificados sin inspección autorizada.

## Perfiles de ejemplo

| Perfil | Navegación propuesta y límite |
|---|---|
| ADMIN | Resumen, puerta, aula, supervisión, comunidad educativa, reportes y administración. Aula requiere toma de control explícita en la integración |
| TEACHER | Mis secciones, aula y solicitudes. Puerta solo con permiso de ejemplo; tutoría/reportes de sección solo con asignación de tutor |
| CONTROL_STAFF | Puerta, mis operaciones y solicitudes en su ámbito. Aula aparece al activar su permiso de ejemplo; sin reportes globales |
| GUARDIAN | Mis estudiantes, hoy, resumen, calendario, historial y perfil. Únicamente un estudiante vinculado ficticio; sin padrón, escáner ni auditoría |

Fuente: [roles y permisos](../../docs/03_actores_roles_y_permisos.md). Las agrupaciones son propuestas de diseño, no permisos nuevos. El cambio de perfil recalcula el contexto disponible y elimina una sección fuera de ese perfil. La sección se conserva al navegar si permanece disponible. Puerta muestra turno en lugar de exigir sección; perfil no exige contexto escolar.

## Interacción y variantes

- Escritorio: navegación lateral y contenido con contexto previo a la acción. Tablet: bloques en una columna cuando falta ancho.
- Hasta 800 px: navegación desplegable, `aria-expanded`, foco al primer destino y Escape para cerrar. Hasta 480 px: tabla en registros compactos, controles apilados. Objetivos de referencia: 360/390/768/1440 px; no fueron inspeccionados visualmente.
- Teclado: enlace para saltar al contenido, controles nativos, foco visible, foco en contenido después de navegar. No hay diálogos ni trampas de foco en esta propuesta.
- Carga/error/conexión/conflicto: mensaje de recuperación sin tabla ni conteos. Vacío: no presenta un contexto asignado. Sesión expirada o sin permisos: se retiran tabla, contexto y navegación de ejemplo.
- Confirmación: variante identificada como ejemplo visual; no anuncia una escritura real. Aula pendiente no se convierte en ausencia; puerta y aula no se condicionan entre sí.

## Aceptación pendiente

La implementación solo se puede iniciar después de la aprobación explícita de esta revisión. Las pruebas automáticas acreditan el comportamiento del prototipo, no una sesión real, responsive observado o auditoría de accesibilidad. La comprobación visual requiere una solicitud expresa del propietario, conforme a AGENTS.md.
