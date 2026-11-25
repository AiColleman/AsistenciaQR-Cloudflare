# Aprobaciones visuales

Registro histórico de revisiones y aprobaciones. Desde la instrucción del propietario del 2026-10-16, Codex genera las pantallas directamente desde la landing aprobada. Los IDs históricos no acreditan aprobación de la nueva referencia.

| Superficie | Estado | Proyecto/pantalla/revisión | Aprobación explícita | Implementación validada |
|---|---|---|---|---|
| ST-00 | REVISION_PRESENTADA | [Propuesta local 01](../design/ST-00/revision-01.md) / `public/design/st-00/index.html` | PENDIENTE | Solo prototipo; integración pendiente |
| ST-01 | APROBADA | [Revisión 08: avisos](../design/ST-01/revision-08.md) / `public/design/st-01/revision-08.html`; composición de revisión 06 conservada | 2026-10-20: «esta bien implemntalo» | Avisos aprobados; T-UX-01-I sigue REVIEW por contexto/MFA |
| ST-02 | APROBADA (escritorio) | [Revisión 01](../design/ST-02/revision-01.md) / `public/design/st-02/index.html` | 2026-10-27: «ESTA BIEN GUARDA EN NEGRAM PARA MAS TARDE IMPLEMENTARLO» | `/access` y SMTP implementados/verificados localmente; T-UX-02-I REVIEW por validación de escritorio y configuración SMTP real autorizada; móvil postergado |
| ST-03 | APROBADA (escritorio) | [Revisión 02](../design/ST-03/revision-02.md) / `public/design/st-03/index.html` | 2026-11-05: «implemena esa pantalla» | T-UX-03-D DONE; integrada en `d296b4d`; T-UX-03-I REVIEW por aceptación visual integrada, móvil postergado |
| ST-04 | SIN_DISENO | — | — | — |
| ST-05 | APROBADA (escritorio) | [Diseño](../design/ST-05/revision-01.md), integración `8dc2b17` | 2026-11-23: «auebo pantalla 5» y cierre sin teclado manual (`a4f6aa8`) | T-UX-05-I DONE |
| ST-06 | APROBADA (escritorio) | [Padrón de estudiantes · revisión 02](../design/ST-06/revision-02.md), integración `7384cf2` | 2026-11-23: «lo apruebo adelante lo que sigue» y «apruealo ya la pantalla 6» | T-UX-06-D y T-UX-06-I DONE |
| ST-07 | APROBADA (escritorio) | [Importación y revisión por fila · revisión 01](../design/ST-07/revision-01.md) / `public/design/st-07/index.html`, integración `0434f16` | 2026-11-23: «me gusta integralo» y «aprobada» | T-UX-07-D y T-UX-07-I DONE |
| ST-08 | SIN_DISENO | — | — | — |
| ST-09 | SIN_DISENO | — | — | — |
| ST-10 | SIN_DISENO | — | — | — |
| ST-11 | APROBADA (escritorio) | [Carnets y credenciales · revisión 02](../design/ST-11/revision-02.md) / `public/design/st-11/index.html`, integración `0029376` | 2026-11-24: «integralo» y «esta aprbada» | `T-UX-11-D` y `T-UX-11-I` DONE |
| ST-12 | APROBADA (escritorio/móvil) | [Control de puerta unificado · revisión 01 (DEC-20: ST-12+13+14)](../design/ST-12/revision-01.md) / `public/design/st-12/index.html` | 2026-11-24: «ya implementalo» | `T-UX-12-D` y `T-UX-12-I` DONE ([evidencia](evidencias/T-UX-12-I.md)); revisión UX integral al cierre de Fase 1 con dataset sintético |
| ST-13 | CONSOLIDADA_EN_ST12 | Absorbida en `ST-12` por `DEC-20` (`ADR-17`) | — | — |
| ST-14 | CONSOLIDADA_EN_ST12 | Absorbida en `ST-12` por `DEC-20` (`ADR-17`) | — | — |
| ST-15 | APROBADA (escritorio/móvil) | [Asistencia en aula unificada · revisión 02 (DEC-20 + DEC-21: Vista Docente + Monitor Admin)](../design/ST-15/revision-02.md) / `public/design/st-15/index.html` | 2026-11-25: «LO APRUEBO IMPLEMENTALO» | `T-UX-15-D` (`6e39681`) y `T-UX-15-I` DONE ([evidencia](evidencias/T-UX-15-I.md)); revisión UX integral al cierre de Fase 1 con dataset sintético |
| ST-16 | CONSOLIDADA_EN_ST15 | Absorbida en `ST-15` por `DEC-20` (`ADR-17`) | — | — |
| ST-17 | CONSOLIDADA_EN_ST15 | Absorbida en `ST-15` por `DEC-20` (`ADR-17`) | — | — |
| ST-18 | CONSOLIDADA_EN_ST15 | Absorbida en `ST-15` por `DEC-20` (`ADR-17`) | — | — |
| ST-19 | CONSOLIDADA_EN_ST15 | Absorbida en `ST-15` por `DEC-20` (`ADR-17`) | — | — |
| ST-20 | DESCARTADA_DEC20 | Retirada del alcance frontend consolidado (`ADR-17`) | — | — |
| ST-21 | SIN_DISENO | — | — | — |
| ST-22 | SIN_DISENO | — | — | — |
| ST-23 | SIN_DISENO | — | — | — |
| ST-24 | SIN_DISENO | — | — | — |
| ST-25 | SIN_DISENO | — | — | — |
| ST-26 | SIN_DISENO | — | — | — |
| ST-27 | SIN_DISENO | — | — | — |
| ST-28 | SIN_DISENO | — | — | — |
| ST-29 | SIN_DISENO | — | — | — |
| ST-30 | SIN_DISENO | — | — | — |
| ST-31 | SIN_DISENO | — | — | — |
| ST-32 | SIN_DISENO | — | — | — |
| ST-33 | SIN_DISENO | — | — | — |
| ST-34 | SIN_DISENO | — | — | — |

## Base visual aprobada — landing

Antecedente sustituido para ST-00: Project Stitch `1830632976657913360`; pantallas Desktop `259b624252d44270be6e5918ada45dda` y Mobile `6349987db7a74e539a5ca7b5dcb4ce47`, presentadas sin aprobación. Se conserva su identidad histórica; no corresponden a la propuesta local 01.

El propietario aprobó `C:/Users/yaran/Downloads/compracto/compacto.html` con «okey eso aplicaremos al sistem real, guardalo en engram» (2026-10-16, Engram 728). Después indicó «ya no lo haremos con stich» y autorizó «entonces adelnate con la implementacion de la lading».

La copia integrada está en `public/landing/index.html`; conserva composición, paleta, animaciones y el bloque WebGL del carnet. La aprobación corresponde a esta base de landing, no a todas las variantes operativas de ST-00. Las revisiones Stitch de la tabla quedan como antecedentes; no son la revisión implementada. Se conserva el nombre del archivo para no romper enlaces históricos.

Validación funcional y estado de la entrega: [evidencia T-UX-00-I](evidencias/T-UX-00-I.md). No se declara aprobado el resto del sistema visual, las pantallas de acceso ni la navegación autenticada.
