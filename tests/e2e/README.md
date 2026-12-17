# Pruebas End-to-End (E2E) con Playwright — Guía paso a paso (AsistenciaQR)

Esta carpeta permite ejecutar pruebas automáticas de navegador real (Chromium) sobre **AsistenciaQR** (`https://demo.controldeasistenciampb.art` o entorno local).

---

## 1. Instalación inicial (una sola vez tras clonar el repo)

Abre PowerShell en la carpeta del proyecto y ejecuta:

```powershell
npm install
npx playwright install chromium
```

---

## 2. Ejecutar pruebas E2E públicas (NO requieren contraseña)

Verifica portada (`/`), protección de `/workspace`, validación de credenciales incorrectas en `/login`, y que **Swagger UI** (`/api-docs` y `/api-docs/openapi.json`) respondan `200 OK`:

```powershell
npm run test:e2e
```

---

## 3. Ejecutar pruebas E2E completas con sesión iniciada

Pasa las credenciales de una cuenta de prueba (por ejemplo, Control de Puerta, Docente, Padre o Admin):

```powershell
$env:E2E_EMAIL="tu_correo_prueba@ejemplo.com"
$env:E2E_PASSWORD="tu_password"
# Opcional: solo si la cuenta es ADMIN con MFA activo
# $env:E2E_MFA_CODE="123456"

npm run test:e2e
```

*(Para limpiar las variables luego: `Remove-Item Env:E2E_EMAIL, Env:E2E_PASSWORD, Env:E2E_MFA_CODE -ErrorAction SilentlyContinue`).*

*(Si deseas ver el navegador abriéndose paso a paso frente a ti, ejecuta `npx playwright test --headed` o el modo interactivo `npm run test:e2e:ui`).*

---

## 4. Abrir el reporte visual HTML (ideal para evidencias)

Después de correr las pruebas, abre el reporte interactivo con tiempos y capturas:

```powershell
npx playwright show-report
```
