import { test, expect } from '@playwright/test';

test.describe('Acceso · interfaz y navegación por teclado', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#login-submit')).toBeVisible();
  });

  for (const [width, height] of [[360, 800], [1366, 768]]) {
    test(`Formulario sin desplazamiento horizontal a ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.evaluate(async () => { await document.fonts.ready; });
      const overflow = await page.evaluate(() =>
        document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(1);
      for (const selector of ['#email', '#password', '#login-submit']) {
        const control = page.locator(selector);
        await control.scrollIntoViewIfNeeded();
        await expect(control).toBeInViewport({ ratio: 0.95 });
        await control.click({ trial: true });
      }
    });
  }

  test('Tab lleva del correo al campo de contraseña', async ({ page }) => {
    await page.locator('#email').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#password')).toBeFocused();
  });

  test('El botón muestra y vuelve a ocultar la contraseña', async ({ page }) => {
    const field = page.locator('#password');
    const button = page.locator('#password-toggle');
    await expect(field).toHaveAttribute('type', 'password');
    await button.click();
    await expect(field).toHaveAttribute('type', 'text');
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await button.click();
    await expect(field).toHaveAttribute('type', 'password');
    await expect(button).toHaveAttribute('aria-pressed', 'false');
  });

  test('El enlace de recuperación abre el campo de correo', async ({ page }) => {
    await page.getByRole('link', { name: '¿Olvidaste tu contraseña?' }).click();
    await expect(page).toHaveURL(/\/access\?flow=recovery/);
    await expect(page.locator('#recovery-email')).toBeVisible();
  });
});
