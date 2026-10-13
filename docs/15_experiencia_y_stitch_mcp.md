# 15. Experiencia de uso y Stitch MCP

## 1. Flujo obligatorio

El usuario exige Stitch por MCP para toda tarea frontend. Estos documentos contienen briefs, no diseños ya generados. El agente verifica las herramientas realmente expuestas en su editor; no inventa comandos, screen IDs ni conexión operativa.

Por superficie: leer reglas/contratos → recuperar diseño aprobado por MCP → completar brief → generar/refinar → revisar estados/móvil/accesibilidad → presentar revisión concreta → obtener aprobación explícita → registrar evidencia → implementar → probar comportamiento y fidelidad → presentar implementación funcional. Cambios visibles repiten aprobación de la revisión afectada. Corrección interna sin cambio visual recupera contexto MCP y comprueba fidelidad; no exige rediseño artificial.

Si MCP falla, bloquear solo frontend afectado y continuar tareas independientes autorizadas. No sustituir por UI genérica ni aprobar por silencio. Un conjunto de variantes puede aprobarse de forma explícita, enumerado. No generar una aplicación entera antes de revisar el primer flujo crítico.

## 2. Dirección visual

Aplicación operativa institucional, español de Perú, legibilidad y acciones estables. Primero contexto (puerta/aula, fecha, sección), luego identidad y estado, después acción. No mezclar dos controles con el mismo color sin etiqueta. Evitar tarjetas vacías o gráficos decorativos. Diseño debe permitir escaneo frecuente con celular de prestaciones modestas.

REFERENCIAS de evaluación: móvil 390×844, desktop 1440×900, soporte mínimo 360 px y tablet 768. Objetivos táctiles al menos 24×24 CSS px conforme criterio aplicable y preferencia práctica 44 px en acciones frecuentes. WCAG 2.2 AA como objetivo verificable, no certificación automática: contraste, teclado, foco, etiquetas, anuncios de estado y significado que no dependa solo de color/audio.

## 3. Estados obligatorios

Carga, vacío, error, permisos insuficientes, red interrumpida, sesión expirada, éxito y conflicto de versión. Para cámara: sin permiso, dispositivo no disponible, cámara elegible, enfoque/QR inválido. Para aula: PLANNED, OPEN propio/ajeno, cierre en proceso, CLOSED, revisión, transferencia pendiente, resumen obsoleto. Para familias: día no lectivo, matrícula no iniciada, pendiente, presente, ausencia, revisión, datos actualizados hace X y fallo de consulta.

## 4. Diseño reutilizable

Sistema visual y componentes se aprueban primero; cada pantalla reutiliza versiones aprobadas, con estados específicos. Guardar tokens, navegación, recursos, nombres y referencias reales. Briefs individuales en `prompts/stitch/`. El catálogo de superficies de documento 16 enlaza requisitos y tareas. Un carnet o PDF con diseño visible también utiliza Stitch según el requisito del usuario.

## 5. Evidencia

Registrar tarea, superficie, prompt exacto, herramienta real, proyecto, pantalla, revisión, capturas sintéticas, variantes cubiertas, aprobación literal/fecha, commit, pruebas y validación funcional. Estado inicial de todas las pantallas: SIN_DISENO. No enviar fotos/datos de menores, tokens o claves a servicios de diseño.
