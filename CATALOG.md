# Catalog

Every reusable piece of qa-core-framework, one line each. Check here before writing a helper in a project; if it's
listed, use it. Projects that need something missing open an issue in this repo.

## I want to…

| I want to… | Use | Guide |
| --- | --- | --- |
| Log what a test does | `createLogger` | [docs/logging.md](docs/logging.md) |
| Read env vars and `.env` files, typed and checked | `defineEnv`, `env.*` | [docs/env.md](docs/env.md) |
| Set up `playwright.config.ts` | `defineQaConfig`, `qaProjects` | [docs/config.md](docs/config.md) |
| Log in once and reuse the session | `withAuth`, `authStatePath` | [docs/config.md](docs/config.md#example) |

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
| `defineQaConfig(options)` | Shared Playwright config: CI retries, reporters (list, HTML, JUnit), traces, timeouts. `use` and `expect` merge. [Guide](docs/config.md) |
| `qaProjects` | Ready-made `chromium`, `firefox` and `webkit` projects. [Guide](docs/config.md) |
| `withAuth(projects, { role })` | Adds a `<role>.setup.ts` login project and reuses its saved session. [Guide](docs/config.md) |
| `authStatePath(role)` | `playwright/.auth/<role>.json`. [Guide](docs/config.md) |
| `defineEnv(shape, options)` | Loads `.env` + `.env.<QA_ENV>`, validates, returns typed values; one error lists every problem. [Guide](docs/env.md) |
| `env.string/bool/url/int()` | Zod helpers for env vars (`bool` reads true/1/yes/on and false/0/no/off; `url` is http(s) only). [Guide](docs/env.md) |
| `EnvError` | Error thrown by `defineEnv`, listing every bad variable. [Guide](docs/env.md) |
| `z` | Zod, re-exported for custom env shapes. [Guide](docs/env.md) |

### Logging

| Export | Purpose |
| --- | --- |
| `createLogger(scope)` | `INFO  [scope] message` lines; level from `LOG_LEVEL`; `.child('area')`. [Guide](docs/logging.md) |

Coming next: fixtures, API client, test data, cleanup, page objects.
