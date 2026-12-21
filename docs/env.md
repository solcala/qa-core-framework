# Environment variables: `defineEnv`

## When to use it

To read settings a run needs (base URL, user names, passwords, feature switches) in one place, typed and checked at
start-up. A missing or wrong value stops the run before any test starts, with one error that lists every problem.

## Example

Define the settings once, in a file of their own (`env.ts`), with defaults where a safe one exists:

<!-- example: examples/playground/env.ts -->

```ts
import { defineEnv, env } from '@solcala/qa-core';

export const config = defineEnv(
  {
    BASE_URL: env.url().default('http://localhost:3100'),
    ADMIN_USER: env.string().default('admin'),
    ADMIN_PASSWORD: env.string().default('playground'),
  },
  { dir: import.meta.dirname },
);
```

Then import `config` wherever a value is needed, in `playwright.config.ts` or in a spec:

<!-- example: examples/playground/tests/env.spec.ts -->

```ts
import { config } from '../env.js';
// …
await expect(
  page.getByRole('main').getByRole('heading', { name: `Welcome, ${config.ADMIN_USER}` }),
).toBeVisible();
```

Try it: `npm run try -- env`, then again with `ADMIN_USER=sol npm run try -- env`.

## Options

**Where values come from**, highest first:

1. Variables already set in the shell or CI (empty ones count as unset).
2. `.env.<QA_ENV>`, e.g. `.env.staging`. `QA_ENV` defaults to `local` and is read from the shell only.
3. `.env`.
4. The `.default()` in the shape.

Values read from the shell or the files are trimmed before they're checked (`.default()` values are used as
written). With the default `source`, file values are also copied into `process.env`, so the rest of the run sees
them.

**Helpers** (each is a zod schema, so `.default()`, `.optional()` and other zod methods work):

| Helper | Accepts | Type you get |
| --- | --- | --- |
| `env.string()` | any text | `string` |
| `env.url()` | `http://` or `https://` URLs only | `string` |
| `env.bool()` | `true/1/yes/on`, `false/0/no/off`, any case | `boolean` |
| `env.int()` | whole numbers | `number` |

For other shapes use `z`, re-exported from `@solcala/qa-core` (e.g. `z.enum(['chromium', 'webkit'])`).

**Second argument:** `dir` is the folder holding the `.env` files (default: the working directory; pass
`import.meta.dirname` so it works from any folder). `source` replaces `process.env`, mostly for unit specs.

## Common mistakes

- Reading `process.env.X` in specs: untyped, unchecked, and easy to misspell. Add it to `env.ts` instead.
- Committing `.env.local` or real passwords: keep secrets in git-ignored files or CI secrets, and commit an
  `.env.example` with the names only.
- `BASE_URL=localhost:3000`: without `http://`, `env.url()` rejects it.
- Putting `QA_ENV` in `.env`: it chooses which file to read, so it's ignored there. Set it in the shell or CI.
- A default for a real secret: it hides a missing CI secret. Leave real secrets without a default, so the run fails
  clearly (the playground's demo password is not a secret).

## What the output looks like

When values are missing or wrong, the run stops before any test with one `EnvError`:

```txt
EnvError: Invalid environment (QA_ENV=local):
  - BASE_URL: Invalid URL
```

Every bad variable gets its own `-` line, so one run shows everything to fix.
