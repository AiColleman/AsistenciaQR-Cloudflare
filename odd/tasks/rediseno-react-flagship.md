# Rediseño Flagship en Next.js 15 + React 19 + TypeScript (`src/app` + `src/ui`)
Rama: `feature/fundacion-v3` · Arquitectura normativa: `docs/11_arquitectura_c4.md` (Next.js/React + TypeScript sobre `/api/v1/*`).
Metodología: **pantalla por pantalla con aprobación visual en vivo antes de avanzar a la siguiente.**

## Specs
- **S1 — Arquitectura real React/Next.js/TypeScript:** Reemplazar el frontend estático HTML/JS (`public/workspace/`) por componentes reales en `src/app/` y `src/ui/` usando Tailwind CSS v4, Framer Motion y Lucide Icons, preservando 100% del backend `/api/v1/*` sin regresiones.
- **S2 — Diseño Flagship con carácter propio por pantalla:** Transiciones modernas no genéricas (blur-reveal, `layoutId` en sidebar/tabs, drawers deslizantes con resorte, luz reactiva al cursor en tarjetas Bento, números animados), motor de micro-sonidos táctiles Web Audio (con botón de silencio), búsqueda rápida `Ctrl+K` y poda total de elementos innecesarios.
- **S3 — Entrega 1 (Prueba de fuego visual):** Cascarón animado + **Pantalla 1: Panel Institucional del Administrador** (`src/app/workspace/page.tsx`, `src/ui/shell/WorkspaceShell.tsx`, `src/ui/screens/AdminHomeScreen.tsx`) con datos reales (60 alumnos, 6 secciones, 184 días de historial, gráfica interactiva de últimas jornadas, drawer lateral por sección).

## Tasks
- [x] **E1** · `S1, S2, S3` · Direct inline · Base Next.js/Tailwind/Motion/Web Audio + Cascarón luminoso vidrio suave + Pantalla 1 (Panel Institucional del Administrador). · Commit: `b3d84e5`, `5344234` (aprobado en vivo por propietario: «me gusta este modo»).
- [x] **E2** · `S1, S2` · Direct inline · Eliminación total del puente «Abrir módulo operativo», integración en vivo de todos los módulos reales dentro del cascarón vidrio suave en los 4 roles (`WorkspaceModuleHost`), Pantalla nativa React de **Estudiantes** (`StudentsScreen` con drawer lateral de ficha/alta/edición/foto/baja + sub-pestañas animadas), corrección de etiquetas duplicadas de sección (`1.° Grado · A`) y búsqueda `Ctrl+K` real (`/api/v1/students`). · Commit: `e9812f4`
- [ ] **E3** · `S1, S2` · Direct inline · Migración nativa React de Estructura escolar, Horarios/Calendario, Personal y Supervisión/Reportes. · Commit: pending
- [ ] **E4** · `S1, S2` · Direct inline · Migración nativa React de Control de Puerta (cabina óptica inmersiva con sonido contextual al escanear). · Commit: pending
- [ ] **E5** · `S1, S2` · Direct inline · Migración nativa React de Rol Docente (cuaderno de aula táctil con sonido contextual al cerrar lista). · Commit: pending
- [ ] **E6** · `S1, S2` · Direct inline · Migración nativa React de Rol Apoderado (Portal Familiar) + retiro definitivo de `public/workspace/` y `workspace-legacy`. · Commit: pending

## Log
- **L1:** El propietario señaló que el frontend nunca había sido transcrito de HTML/JS plano a Next.js/React/TypeScript según `docs/11_arquitectura_c4.md`, y pidió rediseñar mientras se transcribe, pantalla por pantalla, con estética moderna, transiciones con personalidad, micro-sonidos acordes a cada vista y sin relleno genérico.
- **L2:** «aver» — autorización del propietario para construir la Entrega 1 (Cascarón React animado + Panel Institucional del Administrador) y evaluarla en vivo.
- **L3:** Revisión visual del propietario sobre Entrega 1 + alineación de 4 ejes (2026-11-26): moderno luminoso con vidrio suave (tipo Apple/Arc), barra lateral izquierda borgoña limpia (sin «NUEVO» ni ruido), Inicio ultra enfocado sin caja negra ni gráficas (gráficas solo en Supervisión), texto «Último día de clases», y sonidos estrictamente contextuales sin interruptor en cabecera.
- **L4:** «me gusta este modo, areglalo para que ya no diga operativo» — aprobación visual del modo luminoso vidrio suave y solicitud explícita de eliminar la tarjeta puente «Abrir módulo operativo» y el salto a `/workspace-legacy` para que todos los módulos vivan dentro de la misma interfaz React.
