# Validación del paquete y fixtures de contratos

Esta validación comprueba documentación, referencias y esquemas. **No ejecuta la aplicación ni sustituye pruebas de PostgreSQL, cámara, concurrencia, permisos o experiencia de usuario.** Los 200 casos del catálogo permanecen sin ejecutar.

Desde la raíz de la carpeta, en un entorno Python 3.10 o posterior:

```bash
python -m venv .venv-docs
.venv-docs/bin/python -m pip install -r tools/requirements-docs.txt
.venv-docs/bin/python tools/validar_documentacion.py
```

En Windows, el intérprete del entorno está en `.venv-docs/Scripts/python.exe`. Las dependencias son herramientas de validación documental y no fijan el stack de la aplicación.

El script revisa enlaces locales y anclas, estructura Markdown, IDs, dependencias y orden, cobertura de requisitos/tareas/superficies/casos, trazabilidad de API, esquemas OpenAPI y eventos, y ejemplos de payload válidos e inválidos. Finaliza con código distinto de cero ante fallos. No accede a cuentas ni servicios del colegio.

`contracts/ejemplos_validacion.json` contiene datos sintéticos de contrato. Los ejemplos negativos prueban errores de estructura, versión y contexto; autorización, vigencia, horarios y concurrencia siguen siendo validaciones de negocio del servidor que no se acreditan con JSON Schema.

Para auditar que la entrega inicial no contiene progreso ni aprobaciones inventadas, ejecutar adicionalmente:

```bash
.venv-docs/bin/python tools/validar_documentacion.py --baseline
```

No usar `--baseline` después de avances reales: entonces el estado debe reflejar evidencia auténtica. El modo normal admite progreso, y revisa únicamente coherencia estructural y contratos.
