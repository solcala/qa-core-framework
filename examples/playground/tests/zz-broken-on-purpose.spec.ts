import { expect, test } from '@solcala/qa-core';

// Throwaway: fails on purpose to check the failure evidence in CI. Removed before the PR is merged.
test.describe('broken on purpose', { tag: ['@regression', '@ci-check'] }, () => {
  test('a heading that does not exist', async ({ page }) => {
    await test.step('open the dashboard', async () => {
      await page.goto('/');
    });

    await test.step('verify a heading that is not there', async () => {
      await expect(page.getByRole('heading', { name: 'This heading does not exist' })).toBeVisible({ timeout: 2_000 });
    });
  });
});
