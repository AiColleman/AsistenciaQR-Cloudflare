# ST-10 — Apoderados y vínculos · Revisión 01 (`DEC-20` + `DEC-23`)

- **Tarea:** `T-UX-10-D` (Pantalla 4 de 6 consolidadas en `DEC-20`, diseñada bajo el modelo híbrido `DEC-23` / [`ADR-20`](../../docs/adr/ADR-20.md)).
- **Prototipo local:** [public/design/st-10/index.html](../../public/design/st-10/index.html)
- **Estado:** `REVIEW` (pendiente aprobación explícita del propietario antes de pasar a `T-UX-10-I`).

## Qué resuelve este diseño híbrido (`DEC-23`)

1. **Ubicación natural:** integrada como **4.ª pestaña dentro de `Estudiantes`** (*Listado y fichas · Padrón de estudiantes · Carnets y credenciales · **Apoderados y vínculos***).
2. **Vía 1 — Volantes QR familiares por salón (estilo ClassDojo, cero digitación manual):**
   - Seleccionas una sección (o todo el colegio) y descargas en 1 clic un **PDF de volantes cortables** (1 por alumno, con QR + código alfanumérico de un solo uso ej. `MPB-7K4X-92` vinculado internamente al estudiante).
   - El propio padre escanea en su celular, registra su nombre, parentesco, celular real (`+51`), correo opcional y contraseña, quedando creado y vinculado automáticamente a su hijo (y puede sumar hermanos escaneando el segundo volante en su misma cuenta).
3. **Vía 2 — Importación masiva por Excel/CSV con vista previa:**
   - Si el colegio sí entrega Excel con datos de apoderados, mapea por código/documento del alumno (**nunca adivina por apellido**), **agrupa hermanos automáticamente** bajo un solo apoderado cuando coinciden celular/correo/DNI, y muestra filas listas vs. rechazadas antes de confirmar.
4. **Doble vista operativa + control puntual:**
   - Puedes alternar entre **Cobertura por estudiante** (para detectar al instante quién sigue sin apoderado) y **Familias y hermanos** (para ver a los hermanos agrupados bajo un mismo padre), registrar altas aisladas a mitad de año y **revocar vínculos al instante** con motivo auditado.
5. **Base lista para Portal 100 % lectura (`ST-26`) y Fase 2 (\$0):**
   - Guarda celular `+51` y marca de **contacto principal** para los avisos en tiempo real de Fase 2 (*1.° Telegram · 2.° PWA/App instalable · futuro WhatsApp*).

## Links directos para revisar (servidor local `127.0.0.1:47838`)

- [Vista principal — Cobertura por estudiante](http://127.0.0.1:47838/design/st-10/index.html)
- [Vista agrupada — Familias y hermanos](http://127.0.0.1:47838/design/st-10/index.html?estado=familias)
- [Diálogo: Volantes QR familiares por salón (estilo ClassDojo)](http://127.0.0.1:47838/design/st-10/index.html?estado=volantes-qr)
- [Diálogo: Importar Excel de apoderados (agrupación de hermanos)](http://127.0.0.1:47838/design/st-10/index.html?estado=importar-excel)
- [Diálogo: Registrar apoderado puntual](http://127.0.0.1:47838/design/st-10/index.html?estado=registrar)
- [Filtro directo: Estudiantes sin apoderado](http://127.0.0.1:47838/design/st-10/index.html?estado=sin-apoderado)
- [Diálogo: Revocar vínculo familiar](http://127.0.0.1:47838/design/st-10/index.html?estado=revocar)
- [Sin permisos de administración (403)](http://127.0.0.1:47838/design/st-10/index.html?estado=sin-permisos)
- [Estado vacío inicial](http://127.0.0.1:47838/design/st-10/index.html?estado=vacio)
- [Error de carga recuperable](http://127.0.0.1:47838/design/st-10/index.html?estado=error)
