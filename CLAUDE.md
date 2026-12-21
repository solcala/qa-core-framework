# qa-core-framework

A shared, AI-driven Playwright + TypeScript QA framework. Portfolio projects (each in its own repo) install its
packages, so dependencies, helpers, rules and AI context are updated once and picked up everywhere.

## Packages

| Package | Folder | What it holds |
| --- | --- | --- |
| `@solcala/qa-core-standards` | `packages/standards` | ESLint, tsconfig, Prettier, markdownlint and commitlint presets; project templates |
| `@solcala/qa-core` | `packages/core` | Base Playwright config, env loading, logger; fixtures, page objects, API client and test data coming |
| `@solcala/qa-core-ai` | `packages/ai` (coming) | AI provider, ai-eval, healer, triage |

`examples/` holds small projects that use the packages from the workspace; they double as the framework's own
end-to-end tests. `examples/playground` is the main one: a local demo app plus one usage spec per feature.
`CATALOG.md` lists every reusable piece: check it before writing a helper.

## Commands

| Command | What it does |
| --- | --- |
| `npm run build` | Build every package that has a build step |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` / `npm run lint:md` | ESLint / markdownlint |
| `npm run format` / `npm run format:check` | Prettier: write / check only |
| `npm test` | Unit specs of the packages (Playwright runner) |
| `npm run test:examples` | Example projects' tests (the playground; packages don't define a `test` script) |
| `npm run try -- <feature>` | Run one playground spec (e.g. `logging`) and open its HTML report; add flags like `--headed`, `--trace on`, `--ui` |
| `npm run changeset` | Describe a change to a published package |

Run typecheck, lint, format:check, lint:md and `npm test` before every commit.

## Versions

- One toolchain for every project: Playwright **1.66.0**, TypeScript **6.0.x** (typescript-eslint doesn't support
  7 yet), ESLint 10, Node 24 (`.nvmrc`; 22.13+ supported), npm workspaces.
- `@playwright/test` is pinned exactly. CI runs in `mcr.microsoft.com/playwright:v<same version>-noble`, and
  `npm run check:playwright-image` fails if the two differ. Update both together.
- Dependabot groups the toolchain into one weekly PR. When it bumps `@playwright/test`, `npm ci` fails until
  `packages/core`'s exact peer pin is updated, then `check:playwright-image` until the container tags (in
  `.github/workflows/*.yml` and `azure-pipelines.yml`) are: fix all three in the same PR. That's intended.
  Projects get the framework through one grouped PR per release (`packages/standards/templates/dependabot.yml`).

## Writing tests (framework rules; projects inherit them)

- **Imports:** `test` and `expect` come from `@solcala/qa-core`, never from `@playwright/test`. No direct
  `@faker-js/faker`, `axios`, `node-fetch` or global `fetch`: use the framework's fixtures. ESLint enforces this;
  a project may `allow` an exception only with a `// reason:` comment.
- **Locators, user-facing first:** `getByRole` with a name → `getByLabel` → `getByPlaceholder` → alt text →
  `getByTitle` → `getByText` (stable static text only) → `getByTestId`. Scope to the nearest landmark (banner,
  navigation, main, dialog, table row). CSS or XPath only as a last resort, with a `//` comment saying why.
- **Steps:** each test is named `test.step` blocks, do → verify, readable like a manual test case.
- **Assertions:** web-first only. `expect.soft` for several independent checks of one end state; a hard `expect`
  for preconditions later steps depend on.
- **No** `waitForTimeout`, `networkidle`, `.only` or `any`.
- **Page objects** hold locators and actions only; assertions live in specs. Use fixtures, not `beforeEach`.
- **Test data:** unique (`uniqueMarker`), seeded (the seed is logged so a failure can be replayed), created by the
  test and cleaned up by it. Never depend on existing demo data or record counts.
- **Tags:** `@smoke` (critical paths only), `@regression`, `@api`, `@visual`, `@a11y`, `@flaky`, plus one section
  tag per `describe`.

## Changing the framework

- Every new or changed export: unit spec in the package's `test/`, a usage spec in `examples/playground/tests/`, a
  line in `CATALOG.md`, and a changeset.
- Keep packages light: a dependency only some projects need goes in its own module or package.
- Breaking changes need a `major` changeset and a migration note in the changeset text.

## Workflow

- One branch and one PR per change; never commit on `main`. Conventional commits (commitlint enforces them).
- Small PRs: about 10 files or 400 changed lines at most (tests included), one topic each. If a change grows past
  that, stop and propose a split. Mechanical changes (renames, formatting) go in their own PR.
- Every PR description has a "read in this order" list and a **How to try it** section (command + what you should
  see).
- Before a PR: rebase on `main`, run the checks above, and run the `code-reviewer` agent. After opening it, comment
  `@coderabbitai review`.
- The repo owner merges PRs.
- When CodeRabbit or the owner finds something the `code-reviewer` agent missed, add a general check for it to
  `.claude/agents/code-reviewer.md` in a follow-up PR (the kind of mistake, not the one instance).
- Plan in chat, not in checkbox dialogs. Before costly steps (watchers, extra review agents, long reruns), offer a
  cheap and a thorough option and let the owner choose; default to the cheap one.
- Work may move between this terminal and a Claude Project in the cloud. The shared state is GitHub (branches, PRs)
  plus the "Status" section of the Notion implementation-plan page. On handoff: push the branch and update the
  status. On pick-up: pull and read the status first. One session works on a branch at a time.
- Never commit secrets, `.env` files, `PROJECT_PLAN.md`, `TEST_STRATEGY.md` or `LEARNING_BACKLOG.md`.
