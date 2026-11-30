import { expect, test } from '@playwright/test';
import { authStatePath, defineQaConfig, qaProjects, withAuth } from '../src/index.js';
import { withEnv } from './helpers.js';

test.describe('defineQaConfig', { tag: '@core' }, () => {
  test('CI mode defaults from process.env.CI', () => {
    withEnv({ CI: 'true', QA_WORKERS: undefined }, () => {
      expect(defineQaConfig()).toMatchObject({ retries: 2, forbidOnly: true });
    });
    withEnv({ CI: undefined, QA_WORKERS: undefined }, () => {
      expect(defineQaConfig()).toMatchObject({ retries: 0, forbidOnly: false });
    });
  });

  test('does not mutate the options it receives', () => {
    const options = { use: { trace: 'on' as const }, projects: [qaProjects.chromium] };
    const copy = structuredClone(options);

    defineQaConfig(options);
    withAuth(options.projects);

    expect(options).toEqual(copy);
  });

  test('local defaults: no retries, no forbidOnly, HTML + JUnit reports, Chromium', () => {
    const config = withEnv({ QA_WORKERS: undefined }, () => defineQaConfig({ ci: false }));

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

  test('explicit CI and runner options override the environment-derived defaults', () => {
    withEnv({ CI: 'true', QA_WORKERS: '   ' }, () => {
      expect(defineQaConfig({ ci: false, workers: 3 })).toMatchObject({
        forbidOnly: false,
        retries: 0,
        workers: 3,
      });
      expect(defineQaConfig({ retries: 1, forbidOnly: false })).toMatchObject({ retries: 1, forbidOnly: false });
    });
  });

  test('uses the shared timeouts and artifact settings by default', () => {
    const config = withEnv({ QA_WORKERS: undefined }, () => defineQaConfig());

    expect(config).toMatchObject({
      timeout: 60_000,
      expect: { timeout: 10_000 },
      use: {
        trace: 'on-first-retry',
        screenshot: 'only-on-failure',
        video: 'retain-on-failure',
        actionTimeout: 15_000,
        navigationTimeout: 30_000,
      },
    });
    expect(config.use).not.toHaveProperty('baseURL');
  });

  test('explicit use.baseURL and expect.timeout take precedence', () => {
    const config = withEnv({ QA_WORKERS: undefined }, () =>
      defineQaConfig({
        baseURL: 'https://shortcut.test',
        use: { baseURL: 'https://override.test' },
        expect: { timeout: 2_000 },
      }),
    );

    expect(config.use?.baseURL).toBe('https://override.test');
    expect(config.expect?.timeout).toBe(2_000);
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

  test('QA_WORKERS sets workers as a number or percentage, wins over the option, and rejects anything else', () => {
    expect(withEnv({ QA_WORKERS: '4' }, () => defineQaConfig().workers)).toBe(4);
    expect(withEnv({ QA_WORKERS: '50%' }, () => defineQaConfig({ workers: 2 }).workers)).toBe('50%');

    for (const bad of ['lots', '0', '1e1', '0x4', '4.0', '0%', '150%']) {
      expect(() => withEnv({ QA_WORKERS: bad }, () => defineQaConfig()), bad).toThrow(/QA_WORKERS/);
    }
  });

  test('QA_WORKERS accepts the inclusive limits and trims surrounding whitespace', () => {
    expect(withEnv({ QA_WORKERS: ' 1 ' }, () => defineQaConfig().workers)).toBe(1);
    expect(withEnv({ QA_WORKERS: ' 1% ' }, () => defineQaConfig().workers)).toBe('1%');
    expect(withEnv({ QA_WORKERS: '100%' }, () => defineQaConfig().workers)).toBe('100%');
    expect(() => withEnv({ QA_WORKERS: '101%' }, () => defineQaConfig({ workers: 2 }))).toThrow(/QA_WORKERS/);
  });
});

test.describe('qaProjects', { tag: '@core' }, () => {
  test('each project uses the browser named by its key', () => {
    for (const browser of ['chromium', 'firefox', 'webkit'] as const) {
      expect(qaProjects[browser]).toMatchObject({
        name: browser,
        use: { defaultBrowserType: browser },
      });
    }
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

  test('uses a custom setupMatch and does not duplicate dependencies', () => {
    const projects = withAuth([{ ...qaProjects.chromium, dependencies: ['setup:user'] }], {
      setupMatch: /login\.setup\.ts/,
    });

    expect(projects[0]).toEqual({ name: 'setup:user', testMatch: /login\.setup\.ts/ });
    expect(projects[1]?.dependencies).toEqual(['setup:user']);
    expect(projects[1]?.testIgnore).toEqual([/login\.setup\.ts/]);
  });

  test('keeps existing testIgnore entries and adds the setup file', () => {
    const [, project] = withAuth([{ ...qaProjects.chromium, testIgnore: '**/visual/**' }], {
      setupMatch: 'login.spec.ts',
    });

    expect(project?.testIgnore).toEqual(['**/visual/**', 'login.spec.ts']);
  });

  test('defaults to the user role', () => {
    expect(authStatePath()).toBe('playwright/.auth/user.json');
    expect(withAuth([qaProjects.chromium])[0]).toEqual({ name: 'setup:user', testMatch: 'user.setup.ts' });
  });

  test('separate role groups use their own sessions without changing the input project', () => {
    const project = {
      ...qaProjects.chromium,
      dependencies: ['db-seed'],
      testIgnore: [/visual/, '**/legacy/**'],
      use: { ...qaProjects.chromium.use, storageState: 'existing.json' },
    };

    const [, admin] = withAuth([project], { role: 'admin' });
    const [, auditor] = withAuth([project], { role: 'auditor' });

    expect(admin).toMatchObject({
      dependencies: ['db-seed', 'setup:admin'],
      testIgnore: [/visual/, '**/legacy/**', 'admin.setup.ts'],
      use: { storageState: 'playwright/.auth/admin.json', defaultBrowserType: 'chromium' },
    });
    expect(auditor).toMatchObject({
      dependencies: ['db-seed', 'setup:auditor'],
      testIgnore: [/visual/, '**/legacy/**', 'auditor.setup.ts'],
      use: { storageState: 'playwright/.auth/auditor.json' },
    });
    expect(authStatePath('auditor')).toBe('playwright/.auth/auditor.json');
    expect(project.dependencies).toEqual(['db-seed']);
    expect(project.testIgnore).toEqual([/visual/, '**/legacy/**']);
    expect(project.use.storageState).toBe('existing.json');
  });
});
