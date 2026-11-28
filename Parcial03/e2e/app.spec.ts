import { expect, test } from '@playwright/test';

test('sin sesión muestra la pantalla de login', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'KampusAlert' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible();
});
