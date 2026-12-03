# 09. Datos maestros, importación y carnets

## 1. Preparación escolar

ADMIN crea año, niveles, turnos, grados, secciones, aulas físicas y asignaciones. Registra apertura/cierre del año, calendario y excepciones por nivel/turno/sección. El salón tiene vigencia de uso; reubicar grupo no modifica la identidad de sección ni sus asistencias. Cierre de año conserva consulta; promoción al nuevo año crea nuevas matrículas mediante preview y confirmación, sin copiar asistencias.

Estudiante: código institucional único, nombres, apellidos, estado y foto para verificación. Documento nacional opcional, no clave pública ni requisito de login. Desactivar conserva historia y revoca credencial. Cambios sensibles registran actor/motivo/versión.

## 2. Importación por etapas

Plantillas separadas: estudiantes; matrículas; apoderados/vínculos; asignaciones docentes/tutores; calendario. CSV UTF-8 o XLSX sin ejecutar macros ni fórmulas. Columnas obligatorias, enumeraciones y muestras sintéticas en `contracts/plantillas_importacion.md`. Fotografías por código, no por coincidencia de nombres.

Flujo: carga privada temporal → validación de formato/tamaño → mapeo → validación por fila y contra DB → preview de altas/cambios/rechazos → confirmación ADMIN → commit idempotente → informe por fila. Base técnica 10 MB y 5 000 filas; configuración visible. Foto máxima de carga 2 MB con límites de dimensiones; recodificación segura, eliminación EXIF y miniatura privada.

Revalidar filas al commit para detectar cambios desde preview. Importación parcial solo con selección explícita y listado de rechazadas; nunca éxito genérico ocultando fallos. Cada fila tiene clave determinista del job. Un rollback posterior es compensación auditada, solo cuando no destruye historia utilizada. El padrón institucional requiere validación humana, no inferir tutores por apellidos.

En la carga inicial, la fecha vacía toma el inicio del año y conserva ese origen en el lote confirmado. Si se ajusta el inicio antes de fijar asistencia, las matrículas iniciales se alinean en la misma transacción y quedan auditadas. Una incorporación posterior debe indicar su fecha propia, que no se desplaza. Una vista previa inicial pierde vigencia si cambia el inicio del año y debe generarse de nuevo. Los lotes ya confirmados conservan su respuesta original. Si existen padrones fijados en Puerta o Aula, se bloquea el ajuste automático para proteger el historial y se indica revisarlo en Reportes. Los planes de Aula vacíos y nunca iniciados conservan su identidad y recargan el padrón al consultarlos, sin crear marcas de asistencia. Los lotes antiguos sin origen registrado requieren reconciliación explícita, sin deducirla del nombre del archivo.

## 3. Credencial única utilizable en ambos controles

Un carnet identifica al estudiante; el contexto lo establece el usuario autenticado. Token aleatorio de 256 bits con versión, hash en DB y un activo por alumno. El QR no incluye DNI, nombre, foto, curso ni credenciales de acceso. Una copia del QR sigue siendo posible; la verificación de foto/persona reduce suplantación, no ofrece imposibilidad absoluta.

Emisión: crear PENDING → producir PDF privado fuera de transacción → comprobar artefacto → activar nuevo y revocar anterior en transacción breve. Si falla PDF, mantener anterior salvo revocación urgente explícita. Reimpresión recupera artefacto vigente; reposición rota token. Activación/revocación invalida previews no consumidos de ambos controles. Consumo ya confirmado permanece histórico.

Carnet visual con nombre/foto/código según diseño aprobado: proteger el artefacto porque contiene datos visibles. No guardar token crudo en logs; el PDF privado lo contiene por necesidad. No prometer que una fotografía del carnet sea anónima.

## 4. Vínculos y cuentas

Crear contacto de apoderado no crea acceso automático. ADMIN verifica vínculo, alcance histórico y fecha; invita mediante token de un uso y canal verificado o procedimiento presencial documentado. Teléfono internacional opcional; email verificado cuando se use para acceso. Recuperación no permite autovincular alumnos por saber DNI/código.

Tutor de sección necesita cuenta TEACHER y asignación, independiente del vínculo familiar. Un docente que también sea apoderado puede tener ambos contextos; datos y acciones se autorizan de acuerdo con la operación efectiva.
