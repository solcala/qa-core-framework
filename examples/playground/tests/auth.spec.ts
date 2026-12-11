import { expect, test } from '@solcala/qa-core';

test.describe('auth: withAuth', { tag: ['@smoke', '@auth'] }, () => {
  test('the saved admin session opens the dashboard without logging in', async ({ page }) => {
    await test.step('open the dashboard', async () => {
      await page.goto('/');
    });

    await test.step('verify the admin is already logged in', async () => {
      await expect.soft(page.getByRole('main').getByRole('heading', { name: /^Welcome, / })).toBeVisible();
      await expect.soft(page.getByRole('navigation').getByRole('link', { name: 'Log out' })).toBeVisible();
    });
  });
});
