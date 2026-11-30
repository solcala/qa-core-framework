# @solcala/qa-core-standards

Shared presets for projects built on qa-core-framework.

## Install

The project's `.npmrc`:

```ini
@solcala:registry=https://npm.pkg.github.com
```

```sh
npm install --save-dev --save-exact @solcala/qa-core-standards
```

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
| `expect` inside `pages/` | assertions belong in specs |
| imports between example projects | move shared code into the framework |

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
