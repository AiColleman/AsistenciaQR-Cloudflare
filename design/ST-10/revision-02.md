# ST-10 · Revisión 02

Modo operativo. Complemento a la revisión 01 aprobada para completar `DEC-23`. El propietario autorizó integrar primero los controles del frontend («pimero haz el frontend», 2026-11-25).

[Abrir la revisión de Apoderados y vínculos](http://127.0.0.1:47838/design/st-10/revision-02.html)

- **Editar contacto.** Abrir desde la ficha del apoderado. Confirmar la verificación institucional y registrar el motivo. El contacto principal se modifica dentro del vínculo seleccionado. El flujo de identidad sigue gestionando el correo de inicio de sesión.
- **Revocar código.** Abrir desde el volante pendiente de un estudiante. El motivo se audita. La confirmación invalida el código seleccionado y los vínculos activos conservan su vigencia.
- **Asignar columnas.** Elegir qué encabezado corresponde a cada campo después de cargar el archivo. Revisar los vínculos y grupos identificados antes de confirmar la importación real.

La maqueta usa datos de ejemplo. La aplicación incorpora estos controles dentro de **Estudiantes → Apoderados y vínculos** y los conecta a las operaciones de contacto, revocación e importación.
