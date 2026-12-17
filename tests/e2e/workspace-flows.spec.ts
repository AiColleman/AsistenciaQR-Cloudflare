import { expect, test, type Page } from '@playwright/test';

const email = process.env.E2E_EMAIL?.trim();
const password = process.env.E2E_PASSWORD?.trim();
const mfaCode = process.env.E2E_MFA_CODE?.trim();

async function login(page: Page, userEmail: string, userPassword: string) {
  await page.goto('/login');
  await page.fill('#email', userEmail);
  await page.fill('#password', userPassword);
  await page.click('#login-submit');

  if (mfaCode) {
    const mfaInput = page.locator('#mfa-code');
    if (await mfaInput.isVisible({ timeout: 5_000 }).catch(() => false)) {
      await mfaInput.fill(mfaCode);
      await page.click('#mfa-submit');
    }
  }

  await expect(page).toHaveURL(/\/(workspace|portal)/i, { timeout: 20_000 });
}

test.describe('E2E Autenticado — Recorridos del Workspace', () => {
  test.skip(
    !email || !password,
    'Define E2E_EMAIL y E2E_PASSWORD (y E2E_MFA_CODE si la cuenta tiene MFA) para ejecutar los flujos autenticados.'
  );

  test('inicia sesión, consulta Inicio (hoy e histórico) y verifica API /me', async ({ page }) => {
    await login(page, email!, password!);

    // Confirmar sesión activa vía API con la cookie del navegador
    const meStatus = await page.evaluate(async () => {
      const res = await fetch('/api/v1/me', { credentials: 'same-origin' });
      return res.status;
    });
    expect(meStatus).toBe(200);

    // Si es Admin/Staff en /workspace, probar el selector de fecha de Inicio
    if (page.url().includes('/workspace')) {
      const heading = page.getByRole('heading', { name: 'Inicio', level: 1 });
      if (await heading.isVisible({ timeout: 10_000 }).catch(() => false)) {
        // Abrir el selector de fecha y saltar al último día hábil
        const dateButton = page.locator('header button[aria-haspopup="dialog"]');
        if (await dateButton.isVisible().catch(() => false)) {
          await dateButton.click();
          await page.getByRole('button', { name: 'Último hábil' }).click();
          await expect(page.getByText('Histórico')).toBeVisible();

          // Volver al día actual
          await page.getByRole('button', { name: 'Volver a hoy' }).click();
          await expect(page.getByText('Hoy', { exact: true })).toBeVisible();
        }
      }
    }
  });

  test('cierra sesión correctamente y bloquea acceso posterior a /api/v1/me', async ({ page }) => {
    await login(page, email!, password!);

    const logoutBtn = page.getByRole('button', { name: /Salir|Cerrar sesión/i }).first();
    await expect(logoutBtn).toBeVisible({ timeout: 15_000 });
    await logoutBtn.click();

    await expect(page).toHaveURL(/\/login/i, { timeout: 15_000 });

    const meAfterLogout = await page.evaluate(async () => {
      const res = await fetch('/api/v1/me', { credentials: 'same-origin' });
      return res.status;
    });
    expect(meAfterLogout).toBe(401);
  });
});
