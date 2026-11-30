# @solcala/qa-core-standards

Shared presets for projects built on qa-core-framework.

## Install

GitHub Packages needs a token even for public packages. The project's `.npmrc` (safe to commit, the token
stays in an environment variable):

```ini
@solcala:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

- **Locally:** `gh auth refresh -s read:packages`, then `export NODE_AUTH_TOKEN=$(gh auth token)`.
- **In CI:** give the workflow `permissions: { contents: read, packages: read }`, set
  `NODE_AUTH_TOKEN: ${{ secrets.GITHUB_TOKEN }}` on the install step, and give the project's repo read access in
  the package's settings (Package settings → Manage Actions access).

```sh
npm install --save-dev --save-exact @solcala/qa-core-standards
```

It brings the Node types (`@types/node`) that the tsconfig preset uses.

The commit hooks also need `npm install --save-dev husky lint-staged @commitlint/cli` (the presets only hold the
rules).

## Use

`eslint.config.js`:

```js
import { qaCore } from '@solcala/qa-core-standards/eslint';

export default qaCore({ tsconfigRootDir: import.meta.dirname });
```

`tsconfig.json`:

```json
{ "extends": "@solcala/qa-core-standards/tsconfig", "include": ["**/*.ts"] }
```

`package.json`:

```json
{ "prettier": "@solcala/qa-core-standards/prettier" }
```

`commitlint.config.js`:

```js
export { default } from '@solcala/qa-core-standards/commitlint';
```

## Guardrails

`qaCore()` blocks libraries the framework already wraps, and says what to use instead:

| Blocked | Use instead |
| --- | --- |
| `@playwright/test` | `test` and `expect` from `@solcala/qa-core` |
| `@faker-js/faker` | the `faker` fixture or `defineBuilder` |
| `axios`, `node-fetch`, global `fetch` | the `api` fixture |
| `expect` (or the default / namespace import) inside `pages/` | assertions belong in specs |
| imports between example projects | move shared code into the framework |

The library bans also cover `import('…')` and `require('…')`.

To make an exception, pass `allow` and say why:

```js
export default qaCore({
  tsconfigRootDir: import.meta.dirname,
  // reason: the legacy healing bridge still uses its own HTTP client until v0.3.
  allow: ['fetch'],
});
```

## Templates

- `templates/CLAUDE.project.md`: starting point for the project's `CLAUDE.md`.
- `templates/dependabot.yml`: copy to `.github/dependabot.yml`; setup steps are in the file.

Note: the cross-project rule blocks imports from any `examples/` folder, which matches the framework's layout.
