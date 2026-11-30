import { defineConfig, devices, type PlaywrightTestConfig, type Project } from '@playwright/test';

export interface QaConfigOptions extends PlaywrightTestConfig {
  /** Shortcut for `use.baseURL`. */
  baseURL?: string;
  /** CI mode (retries, forbidOnly, workers). Defaults to `!!process.env.CI`. */
  ci?: boolean;
}

/** Ready-made browser projects: `projects: [qaProjects.chromium, qaProjects.webkit]`. */
export const qaProjects = {
  chromium: { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  firefox: { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
  webkit: { name: 'webkit', use: { ...devices['Desktop Safari'] } },
} satisfies Record<string, Project>;

/**
 * Shared Playwright defaults. `use` and `expect` are merged with yours; anything else you pass replaces the default.
 *
 * - CI: `forbidOnly`, 2 retries, workers from `QA_WORKERS` (a number or a percentage like `50%`).
 * - Reporters: list, HTML (never opens), JUnit at `test-results/junit.xml`.
 * - Traces on first retry, screenshots and videos kept on failure.
 */
export function defineQaConfig(options: QaConfigOptions = {}): PlaywrightTestConfig {
  const { baseURL, ci = !!process.env.CI, use, expect, ...rest } = options;
  const workers = parseWorkers(process.env.QA_WORKERS);

  return defineConfig({
    testDir: './tests',
    fullyParallel: true,
    forbidOnly: ci,
    retries: ci ? 2 : 0,
    ...(workers === undefined ? {} : { workers }),
    timeout: 60_000,
    reporter: [['list'], ['html', { open: 'never' }], ['junit', { outputFile: 'test-results/junit.xml' }]],
    projects: [qaProjects.chromium],
    ...rest,
    expect: { timeout: 10_000, ...expect },
    use: {
      trace: 'on-first-retry',
      screenshot: 'only-on-failure',
      video: 'retain-on-failure',
      actionTimeout: 15_000,
      navigationTimeout: 30_000,
      ...(baseURL === undefined ? {} : { baseURL }),
      ...use,
    },
  });
}

function parseWorkers(value: string | undefined): number | string | undefined {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;
  if (/^\d+%$/.test(trimmed)) return trimmed;
  const count = Number(trimmed);
  if (!Number.isInteger(count) || count < 1) {
    throw new Error(`QA_WORKERS must be a positive whole number or a percentage like 50%, got "${trimmed}"`);
  }
  return count;
}
