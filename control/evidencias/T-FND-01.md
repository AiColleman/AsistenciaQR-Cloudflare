# Evidencia de tarea — T-FND-01

- **ID:** T-FND-01
- **Nombre:** Auditar baseline v3 y registrar decisiones
- **Fase:** 1 · **Tipo:** FOUNDATION · **Estado:** DONE
- **Requisitos y casos QA:** Gate documental transversal G0, RNF-07 (mantenibilidad y contratos).
- **Fecha y actor constructor:** 2026-10-13 · Agente Antigravity
- **Commit:** Pendiente de inicialización de Git en T-FND-02.

## 1. Contexto leído y decisiones aplicadas
- Leídos en profundidad: `AGENTS.md`, `README.md`, `docs/00_indice_y_guia.md`, `docs/01_vision_alcance_y_decisiones.md`, `docs/03_actores_roles_y_permisos.md`, `docs/05_control_de_ingreso.md`, `docs/06_asistencia_diaria_en_aula.md`, `docs/07_supervision_y_portal_familiar.md`, `docs/08_reglas_y_casos_de_aceptacion.md`, `docs/11_arquitectura_c4.md`, `docs/19_pruebas_calidad_y_aceptacion.md`, `docs/20_decisiones_pendientes_y_riesgos.md`, `backlog/00_indice.md`, `backlog/00_fundacion.md`, `control/INFORME_AUDITORIA.md`.
- **Decisiones confirmadas (DEC-01 a DEC-15):**
  - Controles 100 % independientes: puerta y aula no se condicionan, ni se auto-completan.
  - Alumnos: ~800 alumnos (primaria mañana, secundaria tarde); horarios configurables reales (DP-01).
  - Aula: 1 vez al día por sección; salón físico no es identidad del grupo.
  - Sesión no iniciada / abandonada = PENDING; prohibido generar faltas automáticas por job.
  - Preview de escaneo con verificación obligatoria de identidad, confirmación explícita y commit atómico antes de mostrar éxito.
  - Responsable único de sesión, transferencia con aceptación y cierre versionado.
  - Cuatro roles: ADMIN, TEACHER, CONTROL_STAFF, GUARDIAN. Tutor es una asignación TEACHER; tutor no edita puerta.
  - Puntualidad en aula ROLL_CALL: no se deduce de la hora del escaneo QR.
  - Notificaciones de asistencia fuera de fase 1; eventos internos listos para fase 2.
  - Cero datos reales de menores en fixtures, prompts, Stitch o logs.
- **Independencia de Fase 2:** Confirmado que ninguna de las 156 tareas de fase 1 depende de las 5 tareas de fase 2 (T-F2-01..05) ni de proveedores externos de mensajería de asistencia.

## 2. Inventario del entorno de ejecución
- **Sistema Operativo:** Windows (PowerShell)
- **Node.js:** v26.7.0 (detectado)
- **npm:** 11.19.0 (detectado)
- **Python:** 3.13.15 con pip 26.2.1
- **PostgreSQL:** Versión 18.6 nativa instalada en `C:\Program Files\PostgreSQL\18\bin` (`psql.exe` disponible), servicio Windows `postgresql-x64-18` en estado `Running`.
- **Docker:** Docker CLI 29.5.3 presente; demonio Desktop apagado (PostgreSQL nativo reemplaza necesidad de contenedor para pruebas locales).
- **Stitch MCP:** Servidor MCP `StitchMCP` activo; validado listado de proyectos existentes mediante `list_projects`.
- **Engram MCP:** Servidor MCP `engram` activo; memoria persistente y tracking ODD conectados.
- **Git:** Actualmente no inicializado en la carpeta de trabajo (`fatal: not a git repository`). Se inicializará en T-FND-02.
- **Código previo:** Cero líneas de código fuente previo; el proyecto inicia en estado limpio desde la especificación v3.

## 3. Pruebas y verificaciones ejecutadas
- Verificación de ausencia de código fuente heredado o dependencias de v2/Ebbiner.
- Verificación de consistencia del catálogo documental y ausencia de ciclos de dependencias en backlog.
- Verificación de herramientas MCP (StitchMCP y Engram) respondiendo con datos reales.
- Comprobación de servicio PostgreSQL 18.6 en ejecución local.

## 4. Pruebas no aplicables
- Pruebas unitarias o de integración de código de aplicación: no aplicables en esta tarea porque aún no se ha generado código fuente de producto.

## 5. Limitaciones, riesgos y siguiente tarea elegible
- **Riesgo:** Iniciar código sin control de versiones Git.
- **Mitigación inmediata:** Ejecutar T-FND-02 (inicializar Git, fijar `.gitignore`, scaffolding de proyecto modular C4).
- **Frontend:** Paralelamente se habilita T-FND-06 para generar ST-00 en Stitch MCP y presentar la revisión para aprobación explícita humana antes de cualquier código de UI.
- **Próxima tarea elegible:** `T-FND-02` (entorno reproducible) y `T-FND-06` (diseño base en Stitch MCP).
