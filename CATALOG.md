# Catalog

Every reusable piece of qa-core-framework, one line each. Check here before writing a helper in a project; if it's
listed, use it. Projects that need something missing open an issue in this repo.

## `@solcala/qa-core-standards`

| Export | Import path | Purpose |
| --- | --- | --- |
| `qaCore(options)` | `@solcala/qa-core-standards/eslint` | Flat ESLint config: strict TypeScript, Playwright rules, framework guardrails |
| tsconfig base | `@solcala/qa-core-standards/tsconfig` | Strict TypeScript settings (`"extends"` it) |
| Prettier config | `@solcala/qa-core-standards/prettier` | `"prettier": "@solcala/qa-core-standards/prettier"` in `package.json` |
| markdownlint config | `@solcala/qa-core-standards/markdownlint` | `"extends"` it from `.markdownlint-cli2.jsonc` |
| commitlint config | `@solcala/qa-core-standards/commitlint` | Conventional commits |
| `CLAUDE.project.md` | `@solcala/qa-core-standards/templates/CLAUDE.project.md` | Starting point for a project's `CLAUDE.md` |
| `dependabot.yml` | `@solcala/qa-core-standards/templates/dependabot.yml` | One grouped PR per framework release |

## `@solcala/qa-core`

All exports come from `@solcala/qa-core`.

### Writing specs

| Export | Purpose |
| --- | --- |
| `test`, `expect` | Use these in specs instead of `@playwright/test` (fixtures extend `test` in the next release) |
| `Page`, `Locator`, `APIRequestContext`, `Project` | Playwright types, re-exported |

### Config and environment

| Export | Purpose |
| --- | --- |
| `defineQaConfig(options)` | Shared Playwright config: CI retries, reporters (list, HTML, JUnit), traces, timeouts. `use` and `expect` merge |
| `qaProjects` | Ready-made `chromium`, `firefox` and `webkit` projects |
| `withAuth(projects, { role })` | Adds a `<role>.setup.ts` login project and reuses its saved session |
| `authStatePath(role)` | `playwright/.auth/<role>.json` |
| `defineEnv(shape, options)` | Loads `.env` + `.env.<QA_ENV>`, validates, returns typed values; one error lists every problem |
| `env.string/bool/url/int()` | Zod helpers for env vars (`bool` reads true/1/yes/on and false/0/no/off; `url` is http(s) only) |
| `EnvError` | Error thrown by `defineEnv`, listing every bad variable |
| `z` | Zod, re-exported for custom env shapes |

### Logging

| Export | Purpose |
| --- | --- |
| `createLogger(scope)` | `INFO  [scope] message` lines; level from `LOG_LEVEL`; `.child('area')` |

Coming next: fixtures, API client, test data, cleanup, page objects.
