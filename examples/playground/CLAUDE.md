# Playground: the framework's platform tests

A small project that uses `@solcala/qa-core` exactly like a portfolio project does, against a local demo app. Each
spec shows one framework feature in real use, and CI runs all of them on every PR. The framework's conventions
(root `CLAUDE.md`) apply here with no exceptions.

## App

- **URL:** `http://localhost:3100`, started by Playwright's `webServer` from `app/server.mjs` (no dependencies)
- **Pages:** `/login` (form), `/` (dashboard, needs the session cookie), `/logout`, `/health`
- **Settings:** `env.ts` (defaults) ← `.env.local` or the shell. See `.env.example`.

## Specs

One file per feature, named after it, so `npm run try -- <feature>` finds it:

| Spec | Shows |
| --- | --- |
| `admin.setup.ts` | Logging in once and saving the session (`authStatePath`) |
| `auth.spec.ts` | `withAuth`: specs start logged in |
| `env.spec.ts` | `defineEnv`: tests and app share typed settings |
| `logging.spec.ts` | `createLogger`: scoped log lines in the report's stdout |

## Adding a feature

1. Extend `app/server.mjs` only as much as the feature needs.
2. Add `tests/<feature>.spec.ts`, written as the example a project would copy.
3. Add a row above, and a "How to try it" section in the PR.

## Tags

- Section tags: `@auth`, `@env`, `@logging`
