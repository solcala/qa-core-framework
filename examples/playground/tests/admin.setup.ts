import { authStatePath, expect, test } from '@solcala/qa-core';
import { config } from '../env.js';

// Runs once before the browser projects (wired by `withAuth` in playwright.config.ts).
test('log in as admin and save the session', async ({ page }) => {
  const main = page.getByRole('main');

  await test.step('log in through the form', async () => {
    await page.goto('/login');
    await main.getByLabel('Username').fill(config.ADMIN_USER);
    await main.getByLabel('Password').fill(config.ADMIN_PASSWORD);
    await main.getByRole('button', { name: 'Log in' }).click();
  });

  await test.step('verify the dashboard and save the session', async () => {
    await expect(main.getByRole('heading', { name: `Welcome, ${config.ADMIN_USER}` })).toBeVisible();
    await page.context().storageState({ path: authStatePath('admin') });
  });
});
