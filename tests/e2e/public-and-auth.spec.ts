import { expect, test } from '@playwright/test';

test.describe('E2E Público, Swagger y Seguridad de Acceso', () => {
  test('la portada institucional carga correctamente y enlaza al acceso', async ({ page }) => {
    const response = await page.goto('/');
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(/María Parado de Bellido|Asistencia/i);
  });

  test('acceder a /workspace sin sesión redirige o exige autenticación', async ({ page }) => {
    await page.goto('/workspace');
    await expect(page).toHaveURL(/\/login/i);
    await expect(page.locator('#email')).toBeVisible();
    await expect(page.locator('#password')).toBeVisible();
  });

  test('login rechaza credenciales inválidas y muestra feedback accesible', async ({ page }) => {
    await page.goto('/login');
    await page.fill('#email', 'no.existe.e2e@colegio-demo.test');
    await page.fill('#password', 'ClaveIncorrecta123!');
    await page.click('#login-submit');

    const feedback = page.locator('#login-feedback');
    await expect(feedback).toBeVisible();
    await expect(feedback).not.toBeEmpty();
  });

  test('Swagger UI (/api-docs) y OpenAPI JSON (/api-docs/openapi.json) responden 200 OK', async ({ page, request }) => {
    const jsonRes = await request.get('/api-docs/openapi.json');
    expect(jsonRes.status()).toBe(200);
    const spec = await jsonRes.json();
    expect(spec.openapi).toMatch(/^3\./);
    expect(Object.keys(spec.paths || {}).length).toBeGreaterThan(10);

    const htmlRes = await page.goto('/api-docs');
    expect(htmlRes?.status()).toBe(200);
    await expect(page.getByText('AsistenciaQR — Swagger UI')).toBeVisible();
    await expect(page.locator('#swagger-ui')).toBeVisible();
  });
});
