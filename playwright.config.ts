import { defineConfig } from '@playwright/test';

/** Unit specs for the framework's own packages. Examples have their own configs. */
export default defineConfig({
  forbidOnly: !!process.env.CI,
  // In CI, JUnit feeds Azure Pipelines' Tests tab (azure-pipelines.yml); GitHub Actions just keeps it.
  reporter: process.env.CI
    ? [['list'], ['html', { open: 'never' }], ['junit', { outputFile: 'test-results/junit.xml' }]]
    : 'list',
  // `fixtures/` holds placeholder files that the lint specs point at; they aren't tests.
  testIgnore: '**/fixtures/**',
  projects: [
    { name: 'standards', testDir: 'packages/standards/test' },
    { name: 'core', testDir: 'packages/core/test' },
  ],
});
