# qa-core-framework

A shared, AI-driven Playwright + TypeScript QA automation framework. Projects install only the packages they need,
and every project gets dependency upgrades, helpers, rules and AI context from one place.

> Status: early development (v0.1 in progress).

## Packages

| Package | What it gives a project |
| --- | --- |
| [`@solcala/qa-core-standards`](packages/standards) | Lint, TypeScript, formatting and commit presets with built-in guardrails; project templates |
| `@solcala/qa-core` (coming) | Base Playwright config, fixtures, page objects, API client, seeded test data |
| `@solcala/qa-core-ai` (coming) | AI-output evaluation, locator healing with human review, failure triage |

See [CATALOG.md](CATALOG.md) for everything that's reusable.

## How projects get updates

1. The framework changes and a new version is published to GitHub Packages.
2. Dependabot opens **one** PR in each project with all `@solcala/qa-core*` updates.
3. The project's CI runs on that PR; merge when green.

## Developing

Requires Node 24 (`nvm use`).

```sh
npm install
npm run typecheck && npm run lint && npm test
```

Conventions for contributors (and for Claude) are in [CLAUDE.md](CLAUDE.md).
