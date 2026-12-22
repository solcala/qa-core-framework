# Logging: `createLogger`

## When to use it

To say what a test, page object or helper is doing, so a failed run's output tells the story. Use it instead of
`console.log`: every line carries a level and a scope, and `LOG_LEVEL` turns the detail up or down without editing code.

## Example

One logger per file; `.child()` narrows the scope to one area:

<!-- example: examples/playground/tests/logging.spec.ts -->

```ts
import { createLogger, expect, test } from '@solcala/qa-core';

// One logger per spec file; `.child()` narrows the scope per area.
const log = createLogger('playground');
// …
const dashboardLog = log.child('dashboard');

await test.step('open the dashboard', async () => {
  dashboardLog.info('Opening the dashboard'); // INFO  [playground:dashboard] Opening the dashboard
  await page.goto('/');
});
// …
dashboardLog.debug('Only printed with LOG_LEVEL=debug');
```

Try it: `npm run try -- logging`.

## Options

| Option | Default | What it does |
| --- | --- | --- |
| `LOG_LEVEL` env var | `info` | Lowest level printed: `debug`, `info`, `warn`, `error` or `silent`. Unknown values fall back to `info` |
| `level` (second argument) | `LOG_LEVEL` | Same, fixed in code; wins over `LOG_LEVEL` |
| `sink` (second argument) | `console` | Where lines go, e.g. to collect them in a unit spec |

Extra arguments after the message (`log.info('Created', user)`) are printed after the line as they are.

## Common mistakes

- `console.log` in specs: no level or scope, and it can't be turned down. Use the logger.
- Logging secrets: passwords and tokens end up in CI logs and reports. Log the user name, not the password.
- Logging instead of asserting: a log line doesn't fail the test. Check the result with `expect`.
- A new `createLogger` in every test: create one per file and use `.child()` for areas.

## What the output looks like

`debug` and `info` go to stdout, `warn` and `error` to stderr. Playwright's list reporter prints them under the test,
and the HTML report shows them in the test's stdout and stderr sections:

```txt
INFO  [playground:dashboard] Opening the dashboard
DEBUG [playground:dashboard] Only printed with LOG_LEVEL=debug
```
