# Plan de implementación del despliegue de AsistenciaQR en OCI

**Fecha de revisión:** 3 de diciembre de 2026  
**Estado:** ejecución del ensayo autorizada el 3 de diciembre de 2026  
**Entorno:** ensayo del colegio completo con datos sintéticos  
**Base verificada:** `codex/piloto-ci-cd` en `e33957a`  

## Objetivo y alcance

Desplegar AsistenciaQR en internet con un padrón sintético de **810 estudiantes**, los dos turnos y un escenario de **200 días lectivos**. El ensayo medirá el registro en Puerta y Aula, el vínculo familiar por QR, la exportación de PDF y el cierre de Puerta con la web cerrada. El presupuesto objetivo es **US$0 de infraestructura al mes**, sujeto a la capacidad y las cuotas disponibles.

La rama de partida tiene CI aprobado, migraciones de PostgreSQL, scripts de simulación y el proceso de cierre. El trabajo pendiente incluye el paquete Linux ARM64, la infraestructura, la carga de datos, los respaldos y el despliegue automático. [CI de partida](https://github.com/JOSECHOCCE/AsistenciaQR/actions/runs/47215112081) · [Despliegue, costos y operación](18_despliegue_costos_y_operacion.md)

## Qué se utilizará

| Capa | Servicio o software | Uso en el ensayo |
|---|---|---|
| Acceso a Oracle | OCI CLI en Windows y perfil temporal | El titular inicia sesión en Oracle. El perfil queda en el equipo que ejecuta el despliegue. Las VMs se administran por SSH con una llave generada localmente. |
| Región y alcance | OCI Always Free, México Central (Querétaro) como región candidata | Confirmar que sea la región principal de la cuenta, revisar recursos existentes y usar un compartimento dedicado al ensayo. |
| Cómputo de aplicación | Una VM `VM.Standard.A1.Flex`, 1 OCPU y 6 GB de RAM | Ubuntu 24.04 LTS ARM64, Docker Engine y Docker Compose. Ejecuta la web, el proceso de cierre y el conector de Cloudflare para la primera prueba. |
| Cómputo de base de datos | Una VM `VM.Standard.A1.Flex`, 1 OCPU y 6 GB de RAM | Ubuntu 24.04 LTS ARM64 y PostgreSQL 18 como servicio de Linux. La versión mayor coincide con la instalación local utilizada. Se fijará la versión de revisión al implementar. |
| Aplicación | Node.js 24, Next.js 15.5.27 y React 19.3.0 | La misma aplicación Next.js sirve las pantallas y las rutas de la API. Las versiones de las dependencias provienen de `package-lock.json`. |
| Dependencias de ejecución | `pg` 8.23.1, `sharp` 0.35.5 y `tsx` 4.23.15 | `pg` conecta los procesos a PostgreSQL, `sharp` procesa imágenes en Linux ARM64 y `tsx` permite ejecutar los scripts actuales del proceso de cierre y de migración. |
| Red | Una red virtual de OCI, una subred pública para APP y una privada para PostgreSQL | Internet Gateway en la subred de APP. La subred de PostgreSQL carece de IP pública y ruta a Internet. SSH y PostgreSQL en DB aceptan tráfico desde el grupo de seguridad de APP. |
| Discos | Dos discos de arranque de 50 GB y un volumen de datos de 50 GB para PostgreSQL | 150 GB inicialmente asignados de la cuota total de 200 GB, si está disponible. Los carnets cifrados se guardan en un directorio persistente del disco de APP y se montan en la aplicación. |
| HTTPS inicial | Cloudflare Quick Tunnel con `cloudflared` en APP | Publica una URL temporal para comprobar el acceso desde el celular y el QR familiar. |
| Acceso fijo | Cloudflare Free y OCI Flexible Load Balancer de 10 Mbps | Con un dominio autorizado, Cloudflare publica la web. El balanceador recibe tráfico HTTPS de Cloudflare y lo entrega a la aplicación. |
| Caché | CDN de Cloudflare | Copias de archivos públicos versionados, comenzando por `/_next/static/*`. Las respuestas de asistencia, sesiones, QR, fotos y PDF privados se configuran con `private, no-store`. |
| Cola y cierre automático | Outbox en PostgreSQL y un proceso Node.js separado | Puerta guarda el evento junto con el ingreso. El proceso de cierre consulta turnos cada cinco segundos. La validación del cierre y la demostración de la cola tienen evidencias distintas. |
| Copias | `pg_dump`, copia del directorio de carnets y OCI Object Storage privado | Respaldos cifrados y verificación de integridad. La retención se define después de medir cuánto pesa una copia y cuánto espacio queda en la cuota de 20 GB de Object Storage. |
| Entrega | GitHub Actions, Docker Buildx y GitHub Container Registry privado | CI verifica cada cambio. Tras aprobar CI, se prepara una imagen `linux/arm64` identificable por commit y digest. La VM APP descarga la versión aprobada con acceso de lectura. |

La implementación registrará los recursos y versiones efectivamente disponibles en la cuenta. [OCI Always Free](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm) · [Imágenes Ubuntu de OCI](https://docs.oracle.com/en-us/iaas/images/ubuntu-2404/index.htm) · [PostgreSQL para Ubuntu](https://www.postgresql.org/download/linux/ubuntu/) · [Buildx en GitHub Actions](https://docs.docker.com/build/ci/github-actions/multi-platform/)

## Red y acceso

```mermaid
flowchart TB
    persona["Navegador o celular"] -->|"HTTPS"| cf["Cloudflare"]
    cf -->|"Primera prueba con Quick Tunnel"| tunnel["cloudflared en VM APP"]
    cf -->|"Dominio fijo con HTTPS Full strict"| lb["Balanceador OCI"]
    tunnel --> app["Next.js en VM APP"]
    lb -->|"Puerto de aplicación por red OCI"| app
    app -->|"TCP 5432 por red privada"| db[("PostgreSQL en VM DB")]
    worker["Proceso de cierre en VM APP"] -->|"TCP 5432 por red privada"| db
    app --> disco[("Disco persistente de carnets")]
```

| Puerto | Origen autorizado | Destino |
|---|---|---|
| TCP 22 | IP administrativa autorizada | VM APP. El acceso de administración a VM DB pasa por APP, mediante SSH por red privada. |
| TCP 443 | Cloudflare | Balanceador público, al activar el dominio fijo. El balanceador presenta un certificado válido para el nombre de origen. |
| TCP 3000 | El conector local en la primera prueba y el grupo de seguridad del balanceador en el acceso fijo | Servicio web. En la prueba inicial se publica en la interfaz local de APP. |
| TCP 5432 | Grupo de seguridad de VM APP | PostgreSQL en la subred privada. VM DB se crea sin IP pública. |

La ruta temporal sirve para comprobar el recorrido desde un teléfono. La validación de caché y balanceador corresponde a la ruta con dominio fijo. [Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/) · [HTTPS Full (strict)](https://developers.cloudflare.com/ssl/origin-configuration/ssl-modes/full-strict/) · [Salida por NAT en OCI](https://docs.oracle.com/en-us/iaas/Content/Network/Tasks/NATgateway.htm)

## Secuencia de implementación

### 1. Confirmar acceso y presupuesto

Preparar OCI CLI y autenticar un perfil temporal con el titular de la cuenta. Consultar la región principal, las cuotas A1, discos, balanceador y almacenamiento. Cada recurso del ensayo debe tener una ruta de uso dentro de Always Free. Si no hay capacidad para las dos A1, se pausa el aprovisionamiento y se documenta el cupo disponible.

**Evidencia de salida.** Perfil validado, región principal confirmada y cantidades anotadas antes de crear recursos. [Sesiones temporales de OCI CLI](https://docs.oracle.com/en-us/iaas/Content/API/SDKDocs/clitoken.htm)

### 2. Preparar y verificar el paquete ARM64

- Incorporar `Dockerfile`, `.dockerignore` y una configuración Compose de ensayo. Compilar Next.js en la arquitectura nativa del constructor. Instalar las dependencias bloqueadas con `npm ci` para el destino `linux/arm64` y probar `sharp` en esa imagen.
- Ejecutar **web** con `npm start` y **cierre** con `npm run gate:closure:worker`. Empaquetar `tsx` de forma que los scripts del proceso y de migración estén disponibles al ejecutarlos. Ambos servicios usan la misma versión aprobada de la aplicación.
- Montar `/srv/asistenciaqr/credentials` en el contenedor web y apuntar `CREDENTIAL_STORAGE_DIR` al montaje. Configurar los secretos fuera del repositorio y de la imagen.

| Variable | Uso |
|---|---|
| `DATABASE_URL` | Conexión privada que usan Next.js y el proceso de cierre con el usuario de aplicación. |
| `DATABASE_MIGRATION_URL` | Conexión del usuario migrador, disponible solo durante la preparación y actualización del esquema. |
| `SESSION_SECRET` | Secreto estable del ensayo que usan los procesos autorizados. Sus copias se resguardan junto con las claves requeridas para recuperar archivos cifrados. |
| `APP_URL` | Dirección HTTPS del ensayo para las funciones que consumen esta configuración. Los volantes se verifican desde el origen público antes de imprimirlos. |
| `CREDENTIAL_STORAGE_DIR` | Ruta montada para los carnets cifrados. |

**Evidencia de salida.** Imagen ARM64 identificada por commit, arranque de web y cierre comprobado, ruta de archivos persistente.

### 3. Crear las VMs y preparar PostgreSQL

Crear la red y los grupos de seguridad. Preparar APP y VM DB. Montar el disco de PostgreSQL y crear la base de ensayo vacía, con los usuarios separados previstos por `db/init_roles.sql` y secretos de este entorno. El esquema y los datos se incorporan juntos en la restauración del paso siguiente.

**Evidencia de salida.** PostgreSQL escucha en la red privada, APP establece conexión con su usuario y el puerto 5432 queda fuera del acceso público.

### 4. Preparar y restaurar el conjunto sintético

- Usar el Excel `outputs/padron-810-simulacion/padron-sintetico-810.xlsx`. Contiene 480 estudiantes de Primaria y 330 de Secundaria.
- Crear una base local aislada, cargar el año, calendario, turnos y padrón, y generar el historial desde los scripts de simulación. El generador actual exige una conexión local y entorno de desarrollo. Verificar su rango efectivo de fechas y completar el escenario de 200 días antes de calcular capacidad.
- Exportar un respaldo lógico del esquema y los datos sintéticos. Restaurarlo en la base de ensayo vacía con los propietarios y permisos correctos. Verificar las migraciones con `npm run db:status` y aplicar las pendientes con `npm run db:migrate`. Preparar cuentas y secretos propios del ensayo. Revisar estudiantes activos, matrículas, secciones, fechas lectivas y conteos por canal.

El máximo teórico para el escenario es **324.000 registros principales de asistencia**. Se medirán aparte índices, auditoría, eventos, fotos y PDF.

**Evidencia de salida.** Padrón y calendario conciliados, reporte con fechas y cantidades efectivamente restauradas. [Simulador](../tools/sim_onboarding.ts)

### 5. Validar operación, capacidad y respaldo

| Comprobación | Evidencia esperada |
|---|---|
| Ingreso por QR | Vista previa, confirmación y registro. Repetir la misma confirmación con su clave de operación conserva un solo ingreso. |
| Aula | Un docente toma y cierra la lista de una sección. Los registros de Aula y Puerta se pueden consultar de forma independiente. |
| Portal Familiar | El apoderado abre el enlace HTTPS desde su celular y vincula el estudiante del volante. |
| Cierre automático | Se programa un cierre en una jornada sintética y se observa el cambio con todos los navegadores cerrados. |
| Cola | Se comprueba en el ensayo que el ingreso y su evento quedaron guardados. Las pruebas de reclamo y reintento de entregas documentan ese comportamiento. |
| Pico de entrada | Con el historial cargado, simular hasta 480 llegadas en 10 minutos, más listas y un PDF. Registrar errores, latencia de confirmación, CPU, memoria y disco. |
| Permisos y caché | La foto o el PDF privado exige el permiso correspondiente. En la ruta estable, un estático público muestra `CF-Cache-Status: HIT`; una respuesta privada conserva su política de no almacenamiento. |
| Recuperación | Crear copia cifrada de PostgreSQL y carnets. Restaurar en una base aislada y verificar conteos, vínculos y una muestra de PDFs. |

El túnel temporal se usa para la prueba funcional. La medición del pico se realiza por la ruta fija cuando esté disponible, o por la red privada para medir la capacidad de APP y PostgreSQL. La frecuencia propuesta es un respaldo cifrado diario. Se documentarán el espacio consumido y el resultado de una restauración antes de aplicar una política de retención. [Operación y recuperación](18_despliegue_costos_y_operacion.md#4-copia-y-restauración)

### 6. Publicar con dominio fijo y activar el CD

1. Con un dominio autorizado, configurar Cloudflare, un balanceador OCI de 10 Mbps y HTTPS Full (strict). Probar la caché con un archivo público versionado y reemitir los QR familiares con el dominio fijo.
2. Hacer que GitHub Actions genere y publique la imagen ARM64 privada después del CI verde. Publicar el commit y digest aprobados para el entorno.
3. Configurar en APP una actualización que consulte el registro con permiso de lectura. Aplicar una versión a la vez, verificar el estado de migraciones y arrancar web y cierre con el mismo digest.
4. Comprobar respuesta HTTPS, conectividad con PostgreSQL y continuidad del proceso de cierre. Si una versión falla, recuperar la imagen anterior cuando el esquema siga siendo compatible. Si la migración no permite volver a esa imagen, detener el CD y revisar la recuperación con el respaldo verificado.

**Evidencia de salida.** CI y versión instalada trazables, ejecución del CD demostrada en el ensayo y recuperación practicada. [Registro privado de GitHub](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry) · [Cuota de GitHub Actions](https://docs.github.com/en/billing/concepts/product-billing/github-actions)

## Aprobación y responsabilidades

El titular revisa el plan, autoriza el uso de la cuenta OCI mediante el perfil temporal y completa el inicio de sesión en Oracle. El equipo de implementación prepara el paquete y la infraestructura, restaura el conjunto sintético, registra las verificaciones y configura el CD. La prueba física de lectura QR se realiza desde un celular del titular o del equipo de prueba.

El paso de ejecución inicial es **validar la sesión y las cuotas de Oracle**. El dominio fijo, el uso diario del colegio y la incorporación de datos reales se deciden con la evidencia del ensayo.
