import { authStatePath, expect, test } from '@solcala/qa-core';
import { config } from '../env.js';

// Runs once before the browser projects (wired by `withAuth` in playwright.config.ts).
test('log in as admin and save the session', async ({ page }) => {
  await test.step('log in through the form', async () => {
    await page.goto('/login');
    await page.getByLabel('Username').fill(config.ADMIN_USER);
    await page.getByLabel('Password').fill(config.ADMIN_PASSWORD);
    await page.getByRole('button', { name: 'Log in' }).click();
  });

  await test.step('verify the dashboard and save the session', async () => {
    await expect(page.getByRole('heading', { name: `Welcome, ${config.ADMIN_USER}` })).toBeVisible();
    await page.context().storageState({ path: authStatePath('admin') });
  });
});
