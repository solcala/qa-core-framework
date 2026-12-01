import { createLogger, expect, test } from '@solcala/qa-core';

// One logger per spec file; `.child()` narrows the scope per area.
const log = createLogger('playground');

test.describe('logging: createLogger', { tag: ['@regression', '@logging'] }, () => {
  test('logs what the test does, with its scope', async ({ page }) => {
    const dashboardLog = log.child('dashboard');

    await test.step('open the dashboard', async () => {
      dashboardLog.info('Opening the dashboard'); // INFO  [playground:dashboard] Opening the dashboard
      await page.goto('/');
    });

    await test.step('verify the log out link', async () => {
      dashboardLog.debug('Only printed with LOG_LEVEL=debug');
      await expect(page.getByRole('navigation').getByRole('link', { name: 'Log out' })).toBeVisible();
    });
  });
});
