# Playwright config and login: `defineQaConfig`, `qaProjects`, `withAuth`

## When to use it

- `defineQaConfig` for every project's `playwright.config.ts`: it brings the shared defaults (CI retries, reports,
  traces, timeouts), so a project's config holds only what's specific to it.
- `qaProjects` to pick browsers without repeating device settings.
- `withAuth` when tests need a logged-in user: log in once in a setup file, save the session, and let every test
  start already logged in.

## Example

<!-- example: examples/playground/playwright.config.ts -->

```ts
import { defineQaConfig, qaProjects, withAuth } from '@solcala/qa-core';
import { config } from './env.js';
// …
export default defineQaConfig({
  baseURL: config.BASE_URL,
  // `tests/admin.setup.ts` logs in once; every spec reuses the saved session.
  projects: withAuth([qaProjects.chromium], { role: 'admin' }),
  webServer: {
    command: 'node app/server.mjs',
    // …
  },
});
```

The setup file logs in and saves the session to `authStatePath(role)`; `withAuth` only wires it up:

<!-- example: examples/playground/tests/admin.setup.ts -->

```ts
import { authStatePath, expect, test } from '@solcala/qa-core';
// …
test('log in as admin and save the session', async ({ page }) => {
  const main = page.getByRole('main');

  await test.step('log in through the form', async () => {
    await page.goto('/login');
    await main.getByLabel('Username').fill(config.ADMIN_USER);
    await main.getByLabel('Password').fill(config.ADMIN_PASSWORD);
    await main.getByRole('button', { name: 'Log in' }).click();
  });

  await test.step('verify the dashboard and save the session', async () => {
    await expect(main.getByRole('heading', { name: `Welcome, ${config.ADMIN_USER}` })).toBeVisible();
    await page.context().storageState({ path: authStatePath('admin') });
  });
});
```

Specs then start logged in, with no login steps of their own:

<!-- example: examples/playground/tests/auth.spec.ts -->

```ts
await test.step('open the dashboard', async () => {
  await page.goto('/');
});
```

Try it: `npm run try -- auth`.

## Options

**`defineQaConfig(options)`** takes any Playwright config option. `use` and `expect` are merged with the defaults;
anything else you pass replaces the default.

| Setting | What you get |
| --- | --- |
| `baseURL` | Shortcut for `use.baseURL` |
| `ci` | `true` when `CI` is set: `forbidOnly` and 2 retries |
| `QA_WORKERS` env var | Workers, a whole number or a percentage like `50%`; wins over `workers` |
| `testDir` | `./tests`, `fullyParallel: true` |
| Reporters | list, HTML (never opens on its own), JUnit at `test-results/junit.xml` |
| Evidence | trace on first retry, screenshot and video kept on failure |
| Timeouts | test 60 s, `expect` 10 s, action 15 s, navigation 30 s |
| `projects` | `[qaProjects.chromium]` |

**`qaProjects`:** `chromium`, `firefox` and `webkit`, each with Playwright's desktop device settings.

**`withAuth(projects, { role, setupMatch })`:** `role` defaults to `user`; `setupMatch` (the setup file) defaults to
`<role>.setup.ts`. The session file is `playwright/.auth/<role>.json`, relative to the working directory.

## Common mistakes

- Calling Playwright's `defineConfig` directly: the project loses the shared defaults and drifts from the others.
- Importing from `@playwright/test`: import `test`, `expect` and the types from `@solcala/qa-core` (ESLint blocks it).
- Logging in inside each test or a `beforeEach`: slow, and the login page gets tested many times. Use `withAuth`.
- Forgetting `storageState` in the setup file: `withAuth` doesn't log in, it only reuses what the setup saved.
- Committing `playwright/.auth/`: it holds live session cookies. Keep it git-ignored.
- Several roles in one `withAuth` call: it handles one role per call. Call it once per group of projects and combine
  the arrays.

## What the output looks like

The setup project runs first, then each browser project:

```txt
  ✓  1 [setup:admin] › tests/admin.setup.ts:5:1 › log in as admin and save the session (224ms)
  ✓  2 [chromium] › tests/auth.spec.ts:4:3 › auth: withAuth › the saved admin session opens the dashboard …
```

After a run, `playwright-report/` holds the HTML report (`npx playwright show-report`) and `test-results/junit.xml`
the JUnit file CI reads.
