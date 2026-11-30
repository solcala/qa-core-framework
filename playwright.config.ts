import { defineConfig } from '@playwright/test';

/** Unit specs for the framework's own packages. Examples have their own configs. */
export default defineConfig({
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  projects: [{ name: 'standards', testDir: 'packages/standards/test' }],
});
