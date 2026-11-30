import { qaCore } from '@solcala/qa-core-standards/eslint';

export default qaCore({
  tsconfigRootDir: import.meta.dirname,
  // reason: the framework itself is built on Playwright; projects get it through the core package.
  allow: ['@playwright/test'],
});
