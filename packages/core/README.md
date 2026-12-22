# @solcala/qa-core

Base Playwright config, env loading and logging for projects built on qa-core-framework. Fixtures, the API client,
test data and page objects are coming.

Specs import `test` and `expect` from here, never from `@playwright/test`:

```ts
import { expect, test } from '@solcala/qa-core';
```

Install (registry and token setup: see `@solcala/qa-core-standards`):

```sh
npm install --save-dev --save-exact @solcala/qa-core
```

`@playwright/test` comes with it as a peer dependency; don't add it to the project yourself.

## Guides

Each guide covers when to use a piece, an example taken from the playground (so it runs in CI), its options,
common mistakes and what the output looks like.

- [Playwright config and login][config]: `defineQaConfig`, `qaProjects`, `withAuth`, `authStatePath`
- [Environment variables][env]: `defineEnv`, `env.*`, `EnvError`
- [Logging][logging]: `createLogger`

Every export is listed in the repo's [`CATALOG.md`][catalog], with an "I want to…" index at the top.

[catalog]: https://github.com/solcala/qa-core-framework/blob/main/CATALOG.md
[config]: https://github.com/solcala/qa-core-framework/blob/main/docs/config.md
[env]: https://github.com/solcala/qa-core-framework/blob/main/docs/env.md
[logging]: https://github.com/solcala/qa-core-framework/blob/main/docs/logging.md

`z` (zod) is re-exported for custom env shapes, so a zod major upgrade is a major upgrade of this package too.
