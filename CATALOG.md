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

Coming in the next PRs: base Playwright config, env loading, fixtures, API client, test data, page objects.
