# DESIGN.md — Sistema Visual Editorial Institucional (`/workspace`)

<!-- impeccable:design-schema 1 -->

## Dirección y Modo

- **Modo:** `Operate` (herramienta operativa diaria para 4 roles: `ADMIN`, `CONTROL_STAFF`, `TEACHER`, `GUARDIAN`).
- **Tono visual:** **Editorial Institucional Moderno** — eleva la identidad aprobada de la *I.E.P. María Parado de Bellido* (`public/landing/index.html` y `ST-01`) hacia una aplicación operativa cálida, nítida y de alta precisión, sin apariencia CRUD genérica ni recuadros anidados.
- **Fuente única de tokens:** `public/workspace/design_system.css`, cargada primero en `public/workspace/index.html` antes de `workspace.css` y las hojas por módulo.

## Paleta y Superficies

| Token | Valor | Uso |
|---|---|---|
| `--bg-canvas` | `#FAF5EF` | Papel marfil cálido de fondo general del workspace |
| `--bg-subtle` | `#F3EAE1` | Rieles de pestañas segmentadas, cabeceras de tabla, pozos secundarios |
| `--bg-surface` | `#FFFFFF` | Superficie operativa principal (tablas, formularios, fichas) |
| `--bg-tint` | `#FDF8F3` | Hover de filas y selección suave |
| `--wine` | `#7A243A` | Acción primaria, foco, estado activo y acento institucional |
| `--wine-hover` | `#611B2D` | Hover de acción primaria |
| `--wine-deep` | `#4A1423` | Barra lateral institucional (con degradado sutil `#541728 → #3F101E`) |
| `--wine-soft` | `#F8ECEF` | Superficie teñida para chips activos, avisos de marca e indicadores |
| `--peach` | `#E8B49A` | Acento cálido de detalle institucional y bordes de identidad |
| `--ink` | `#231A17` | Texto principal (contraste ≥ 13:1 sobre marfil/blanco) |
| `--ink-secondary` | `#554640` | Subtítulos, descripciones y columnas secundarias |
| `--ink-muted` | `#6F5E57` | Metadatos, ayudas y etiquetas de apoyo (contraste ≥ 4.7:1) |
| `--border-subtle` | `#EAE0D7` | Divisores internos y bordes de superficies planas |
| `--border-default` | `#DDD0C5` | Bordes de controles, inputs y contenedores interactivos |
| `--border-strong` | `#C3AEA1` | Hover en controles y divisores estructurales |

### Estados Semánticos (independientes de color solo, siempre acompañados de etiqueta/icono)

| Estado | Fondo | Borde | Texto | Punto |
|---|---|---|---|---|
| Confirmado / Presente / Activo | `#EBF5EE` | `#C1DEC8` | `#1F5432` | `#2B7A4B` |
| Pendiente / Tardanza / Atención | `#FDF3E3` | `#ECCDA1` | `#784A0F` | `#C67B1B` |
| Ausente / Error / Alerta | `#FCECEF` | `#EAC0C7` | `#8C1D35` | `#BA2645` |
| Neutro / Informativo | `#F3ECE6` | `#DDD1C7` | `#574842` | `#847169` |

## Tipografía

- **Editorial (`--font-serif`):** `Fraunces` (pesos `400`, `500`, `600`) exclusivamente en la marca institucional, titulares principales (`h1`), estados vacíos destacados y cifras KPI principales. Nunca en botones, etiquetas de formulario ni celdas de tabla.
- **Operativa (`--font-sans`):** `Inter` (pesos `400`, `500`, `600`, `700`) con `font-variant-numeric: tabular-nums` en tablas, horarios, conteos y fechas.
- **Técnica (`--font-mono`):** `JetBrains Mono` solo para códigos de estudiante, documentos, horas exactas y pistas QR.
- **Escala fija (Modo Operate):** `h1` `2rem` (`32px`, `letter-spacing: -0.03em`), `h2` `1.0625rem–1.25rem`, cuerpo `0.875rem` (`14px`), secundario `0.8125rem` (`13px`), metadatos `0.75rem` (`12px`).

## Superficies, Elevación y Reglas de Oficio

1. **Sin tarjetas anidadas:** Una superficie blanca (`--bg-surface`) usa borde `1px solid var(--border-subtle)` y radio `14px`. Sus divisiones internas emplean líneas horizontales o franjas sutiles `--bg-subtle`, nunca tarjetas dentro de tarjetas.
2. **Elevación declarada una sola vez:** Las láminas en flujo usan borde nítido (sin sombra difusa); únicamente los diálogos modales, paneles flotantes y pestañas activas dentro de riel llevan sombra suave con desplazamiento.
3. **Sin kickers ni texto meta:** Prohibidos los subtítulos/etiquetas encima de un `h1` y cualquier frase meta («Mueve el cursor…», «Tu jornada», «Simulación local»).
4. **Controles unificados:** Altura consistente (`40px` en barras de filtro, `42px` en formularios), `<select>` con chevron SVG limpio, anillo de foco accesible (`3px solid rgba(122, 36, 58, 0.22)`), transiciones rápidas `150–200ms`.
5. **Experiencia adaptada a los 4 roles:**
   - **Administrador (`ADMIN`):** Centro de control institucional con estado real de Puerta/Aula y navegación limpia.
   - **Control de Puerta (`CONTROL_STAFF`):** Cabina de escaneo y verificación fotográfica sin ruido administrativo.
   - **Docente (`TEACHER`):** Cuaderno de aula táctil, escaneable y cómodo en móvil y laptop.
   - **Apoderado (`GUARDIAN`):** Portal familiar cálido y sereno, claramente distinto del backoffice escolar.

## Preferencias del propietario para prototipos — 2026-12-08

- Consultar referencias concretas de **21st.dev antes de diseñar o refinar** botones, tablas, tarjetas e iconos. Elegirlas por su utilidad en el recorrido real y documentar las referencias utilizadas.
- Evitar tarjetas genéricas: no resolver todos los indicadores como cajas idénticas con un número y una etiqueta. Establecer jerarquía entre el indicador principal, estados secundarios y acciones.
- Mantener la identidad institucional (borgoña, marfil, Fraunces e Inter). Las referencias de 21st orientan estructura y comportamiento; no sustituyen la identidad del colegio.
- Usar iconos consistentes y con función informativa. No añadir gráficas de tendencias o cifras que no representen datos del sistema.
- Preparar las revisiones en el archivo original de Figma. La integración visible requiere la aprobación explícita del propietario.
- Usar las referencias gratuitas disponibles. Si se agota una cuota, no activar cobros ni contratar planes sin autorización.

Estas preferencias forman parte del contexto de diseño que debe leer Impeccable en este proyecto y se complementan con los briefs de cada superficie.
