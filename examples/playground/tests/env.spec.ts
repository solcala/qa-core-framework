import { expect, test } from '@solcala/qa-core';
import { config } from '../env.js';

test.describe('env: defineEnv', { tag: ['@regression', '@env'] }, () => {
  test('the app and the tests share the settings from env.ts and .env files', async ({ page, baseURL }) => {
    await test.step('verify the Playwright baseURL comes from BASE_URL', () => {
      expect(baseURL).toBe(config.BASE_URL);
    });

    await test.step('open the dashboard', async () => {
      await page.goto('/');
    });

    await test.step('verify the greeting uses ADMIN_USER', async () => {
      await expect(
        page.getByRole('main').getByRole('heading', { name: `Welcome, ${config.ADMIN_USER}` }),
      ).toBeVisible();
    });
  });
});
