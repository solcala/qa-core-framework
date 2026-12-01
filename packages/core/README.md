# @solcala/qa-core

Base Playwright config, env loading and logging for projects built on qa-core-framework. Fixtures, the API client,
test data and page objects are coming.

Specs import `test` and `expect` from here, never from `@playwright/test`:

```ts
import { expect, test } from '@solcala/qa-core';
```

Install (registry and token setup: see `@solcala/qa-core-standards`):

```sh
npm install --save-dev --save-exact @solcala/qa-core
```

`@playwright/test` comes with it as a peer dependency; don't add it to the project yourself.

## `playwright.config.ts`

```ts
import { defineEnv, defineQaConfig, env, qaProjects, withAuth } from '@solcala/qa-core';

const config = defineEnv({ BASE_URL: env.url() });

export default defineQaConfig({
  baseURL: config.BASE_URL,
  projects: withAuth([qaProjects.chromium, qaProjects.webkit], { role: 'admin' }),
});
```

- `defineEnv` loads `.env`, then `.env.<QA_ENV>` (default `local`). Real, non-empty environment variables win, and
  file values are copied into `process.env` for the rest of the run. `QA_ENV` itself comes from the environment
  only. If anything is missing or invalid, one `EnvError` lists all of it. `env.url()` accepts http(s) URLs only.
- `defineQaConfig` sets the shared defaults (CI retries, list + HTML + JUnit reports, traces on retry, timeouts).
  `use` and `expect` are merged with yours; other options replace the default. `QA_WORKERS` (a whole number or
  1%–100%) sets workers in any environment and wins over the `workers` option.
- `withAuth` adds a setup project that runs `<role>.setup.ts` and saves the session to
  `playwright/.auth/<role>.json` (relative to the working directory), then makes each project reuse it. It handles
  one role per call: for several roles, call it once per group of projects and combine the results.

The setup test logs in and saves the session; `withAuth` only wires it up. `tests/admin.setup.ts`:

```ts
import { authStatePath, test } from '@solcala/qa-core';

test('log in as admin', async ({ page }) => {
  await page.goto('/login');
  // …fill in the login form…
  await page.context().storageState({ path: authStatePath('admin') });
});
```

## Logging

```ts
import { createLogger } from '@solcala/qa-core';

const log = createLogger('checkout');
log.info('Order placed'); // INFO  [checkout] Order placed
log.child('api').debug('POST /orders'); // shown when LOG_LEVEL=debug
```

Every export is listed in the repo's `CATALOG.md`.

`z` (zod) is re-exported for custom env shapes, so a zod major upgrade is a major upgrade of this package too.
