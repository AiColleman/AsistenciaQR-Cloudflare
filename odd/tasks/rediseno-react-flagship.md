# Rediseño Flagship en Next.js 15 + React 19 + TypeScript (`src/app` + `src/ui`)
Rama: `feature/fundacion-v3` · Arquitectura normativa: `docs/11_arquitectura_c4.md` (Next.js/React + TypeScript sobre `/api/v1/*`).
Metodología: **pantalla por pantalla con aprobación visual en vivo antes de avanzar a la siguiente.**

## Specs
- **S1 — Arquitectura real React/Next.js/TypeScript:** Reemplazar el frontend estático HTML/JS (`public/workspace/`) por componentes reales en `src/app/` y `src/ui/` usando Tailwind CSS v4, Framer Motion y Lucide Icons, preservando 100% del backend `/api/v1/*` sin regresiones.
- **S2 — Diseño Flagship con carácter propio por pantalla:** Transiciones modernas no genéricas (blur-reveal, `layoutId` en sidebar/tabs, drawers deslizantes con resorte, luz reactiva al cursor en tarjetas Bento, números animados), motor de micro-sonidos táctiles Web Audio (con botón de silencio), búsqueda rápida `Ctrl+K` y poda total de elementos innecesarios.
- **S3 — Entrega 1 (Prueba de fuego visual):** Cascarón animado + **Pantalla 1: Panel Institucional del Administrador** (`src/app/workspace/page.tsx`, `src/ui/shell/WorkspaceShell.tsx`, `src/ui/screens/AdminHomeScreen.tsx`) con datos reales (60 alumnos, 6 secciones, 184 días de historial, gráfica interactiva de últimas jornadas, drawer lateral por sección).

## Tasks
- [ ] **E1** · `S1, S2, S3` · Direct inline · Base Next.js/Tailwind/Motion/Web Audio + Cascarón animado + Pantalla 1 (Panel Institucional del Administrador). · Commit: pending
- [ ] **E2** · `S1, S2` · Direct inline · Pantalla 2: Estudiantes (Directorio con drawer, Padrón, Importar Excel, Carnets 3D interactivos, Familias) — pendiente de aprobación de E1. · Commit: pending
- [ ] **E3** · `S1, S2` · Direct inline · Pantalla 3: Estructura escolar, Horarios/Calendario, Personal y Supervisión/Reportes — pendiente de aprobación previa. · Commit: pending
- [ ] **E4** · `S1, S2` · Direct inline · Pantalla 4: Rol Control de Puerta (Cabina óptica inmersiva con feedback sonoro). · Commit: pending
- [ ] **E5** · `S1, S2` · Direct inline · Pantalla 5: Rol Docente (Cuaderno de aula táctil y fluido). · Commit: pending
- [ ] **E6** · `S1, S2` · Direct inline · Pantalla 6: Rol Apoderado (Portal Familiar cálido e interactivo) + retiro de `public/workspace/` legado. · Commit: pending

## Log
- **L1:** El propietario señaló que el frontend nunca había sido transcrito de HTML/JS plano a Next.js/React/TypeScript según `docs/11_arquitectura_c4.md`, y pidió rediseñar mientras se transcribe, pantalla por pantalla, con estética moderna, transiciones con personalidad, micro-sonidos acordes a cada vista y sin relleno genérico.
- **L2:** «aver» — autorización del propietario para construir la Entrega 1 (Cascarón React animado + Panel Institucional del Administrador) y evaluarla en vivo.
