import { expect, test } from '@playwright/test';
import { authStatePath, defineQaConfig, qaProjects, withAuth } from '../src/index.js';

test.describe('defineQaConfig', { tag: '@core' }, () => {
  test.afterEach(() => {
    delete process.env.QA_WORKERS;
  });

  test('local defaults: no retries, no forbidOnly, HTML + JUnit reports, Chromium', () => {
    const config = defineQaConfig({ ci: false });

    expect(config).toMatchObject({ retries: 0, forbidOnly: false, fullyParallel: true, testDir: './tests' });
    expect(config.reporter).toEqual([
      ['list'],
      ['html', { open: 'never' }],
      ['junit', { outputFile: 'test-results/junit.xml' }],
    ]);
    expect(config.projects?.map((project) => project.name)).toEqual(['chromium']);
    expect(config).not.toHaveProperty('workers');
  });

  test('CI defaults: 2 retries and forbidOnly', () => {
    expect(defineQaConfig({ ci: true })).toMatchObject({ retries: 2, forbidOnly: true });
  });

  test('merges `use` and `expect` with the defaults instead of replacing them', () => {
    const config = defineQaConfig({
      baseURL: 'https://app.test',
      use: { trace: 'on' },
      expect: { toHaveScreenshot: { maxDiffPixels: 10 } },
    });

    expect(config.use).toMatchObject({
      baseURL: 'https://app.test',
      trace: 'on',
      screenshot: 'only-on-failure',
      actionTimeout: 15_000,
    });
    expect(config.expect).toEqual({ timeout: 10_000, toHaveScreenshot: { maxDiffPixels: 10 } });
  });

  test('other options replace the defaults', () => {
    const config = defineQaConfig({ testDir: './specs', projects: [qaProjects.webkit], retries: 1 });

    expect(config).toMatchObject({ testDir: './specs', retries: 1 });
    expect(config.projects?.map((project) => project.name)).toEqual(['webkit']);
  });

  test('QA_WORKERS sets workers as a number or percentage, and rejects anything else', () => {
    process.env.QA_WORKERS = '4';
    expect(defineQaConfig().workers).toBe(4);

    process.env.QA_WORKERS = '50%';
    expect(defineQaConfig().workers).toBe('50%');

    process.env.QA_WORKERS = 'lots';
    expect(() => defineQaConfig()).toThrow(/QA_WORKERS/);
  });
});

test.describe('withAuth', { tag: '@core' }, () => {
  test('adds a setup project and makes each project depend on it and reuse its session', () => {
    const projects = withAuth([qaProjects.chromium, { ...qaProjects.webkit, dependencies: ['db-seed'] }], {
      role: 'admin',
    });

    expect(projects[0]).toEqual({ name: 'setup:admin', testMatch: 'admin.setup.ts' });
    expect(projects[1]).toMatchObject({
      name: 'chromium',
      dependencies: ['setup:admin'],
      use: { storageState: 'playwright/.auth/admin.json', defaultBrowserType: 'chromium' },
    });
    expect(projects[2]?.dependencies).toEqual(['db-seed', 'setup:admin']);
  });

  test('defaults to the user role', () => {
    expect(authStatePath()).toBe('playwright/.auth/user.json');
    expect(withAuth([qaProjects.chromium])[0]).toEqual({ name: 'setup:user', testMatch: 'user.setup.ts' });
  });
});
