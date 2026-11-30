// @ts-check
import eslint from '@eslint/js';
import prettier from 'eslint-config-prettier';
import playwright from 'eslint-plugin-playwright';
import { defineConfig } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const CORE = '@solcala/qa-core';

/**
 * Libraries the framework already wraps. Projects use the framework's version instead,
 * so every project behaves the same and upgrades in one place.
 * @type {{ name: string; message: string }[]}
 */
export const RESTRICTED_IMPORTS = [
  { name: '@playwright/test', message: `Import \`test\` and \`expect\` from '${CORE}' instead.` },
  { name: '@faker-js/faker', message: `Use the \`faker\` fixture or \`defineBuilder\` from '${CORE}' instead.` },
  { name: 'axios', message: `Use the \`api\` fixture (ApiClient) from '${CORE}' instead.` },
  { name: 'node-fetch', message: `Use the \`api\` fixture (ApiClient) from '${CORE}' instead.` },
];

const PAGES_MESSAGE = 'Page objects hold locators and actions only. Put assertions in specs.';

/**
 * Applies even when a project allows `@playwright/test`. `default` is listed too: Playwright's default export is
 * `test`, which carries `test.expect`. Namespace imports (`import * as`) are reported by the same entries.
 */
const NO_ASSERTIONS_IN_PAGES = [CORE, '@playwright/test'].map((name) => ({
  name,
  importNames: ['expect', 'default'],
  message: PAGES_MESSAGE,
}));

/**
 * `no-restricted-imports` only sees `import … from`, so `import('x')` and `require('x')` are caught here.
 * @param {{ name: string; message: string }[]} entries
 */
function dynamicLoadBans(entries) {
  return entries.flatMap(({ name, message }) => [
    { selector: `ImportExpression[source.value='${name}']`, message },
    { selector: `CallExpression[callee.name='require'][arguments.0.value='${name}']`, message },
  ]);
}

/** Dynamic loads in page objects: assertions can't come in through `import()`/`require()` or `test.expect`. */
const PAGE_SYNTAX_BANS = [
  ...[CORE, '@playwright/test'].flatMap((name) => [
    { selector: `ImportExpression[source.value='${name}']`, message: PAGES_MESSAGE },
    { selector: `CallExpression[callee.name='require'][arguments.0.value='${name}']`, message: PAGES_MESSAGE },
  ]),
  { selector: "MemberExpression[object.name='test'][property.name='expect']", message: PAGES_MESSAGE },
];

const CROSS_PROJECT_MESSAGE = 'Projects never import from each other. Move shared code into the framework.';

/**
 * `import()`/`require()` of another example project (`…/examples/…` or `@examples/…`).
 * Telling same-project paths apart needs the importing file's location: planned with the first example (PR5).
 */
const CROSS_PROJECT_SYNTAX_BANS = [
  { selector: 'ImportExpression[source.value=/(^|\\/|@)examples\\//]', message: CROSS_PROJECT_MESSAGE },
  {
    selector: "CallExpression[callee.name='require'][arguments.0.value=/(^|\\/|@)examples\\//]",
    message: CROSS_PROJECT_MESSAGE,
  },
];

const NO_CROSS_PROJECT = {
  group: ['**/examples/**', '@examples/*'],
  message: CROSS_PROJECT_MESSAGE,
};

const TEST_FILES = ['**/tests/**', '**/test/**', '**/*.spec.ts', '**/*.setup.ts'];
const PAGE_FILES = ['**/pages/**'];

/**
 * Flat ESLint config shared by every qa-core-framework project.
 * @param {import('./index.d.ts').QaCoreOptions} [options]
 */
export function qaCore(options = {}) {
  const { tsconfigRootDir = process.cwd(), allow = [], ignores = [] } = options;

  const paths = RESTRICTED_IMPORTS.filter((entry) => !allow.includes(entry.name));
  const restrictFetch = !allow.includes('fetch');
  const syntaxBans = [...dynamicLoadBans(paths), ...CROSS_PROJECT_SYNTAX_BANS];

  return defineConfig(
    {
      ignores: [
        '**/node_modules/',
        '**/dist/',
        '**/playwright-report/',
        '**/test-results/',
        '**/blob-report/',
        '**/playwright/.auth/',
        '**/playwright/.cache/',
        '**/.playwright-mcp/',
        '.claude/',
        ...ignores,
      ],
    },
    eslint.configs.recommended,
    tseslint.configs.strictTypeChecked,
    {
      languageOptions: {
        parserOptions: { projectService: true, tsconfigRootDir },
      },
    },
    {
      // Plain JS config files have no type information.
      files: ['**/*.{js,mjs,cjs}'],
      extends: [tseslint.configs.disableTypeChecked],
      languageOptions: { globals: globals.node },
    },
    {
      rules: {
        'no-restricted-imports': ['error', { paths, patterns: [NO_CROSS_PROJECT] }],
        'no-restricted-syntax': ['error', ...syntaxBans],
        'no-restricted-globals': restrictFetch
          ? ['error', { name: 'fetch', message: `Use the \`api\` fixture (ApiClient) from '${CORE}' instead.` }]
          : 'off',
      },
    },
    {
      files: PAGE_FILES,
      rules: {
        'no-restricted-imports': [
          'error',
          { paths: [...paths, ...NO_ASSERTIONS_IN_PAGES], patterns: [NO_CROSS_PROJECT] },
        ],
        'no-restricted-syntax': ['error', ...syntaxBans, ...PAGE_SYNTAX_BANS],
      },
    },
    {
      files: TEST_FILES,
      extends: [playwright.configs['flat/recommended']],
      rules: {
        'playwright/no-wait-for-timeout': 'error',
        'playwright/no-focused-test': 'error',
        'playwright/no-networkidle': 'error',
        'playwright/prefer-web-first-assertions': 'error',
        // `expectSomething()` helpers count as assertions.
        'playwright/expect-expect': ['warn', { assertFunctionPatterns: ['^expect[A-Z]'] }],
      },
    },
    // Last: turns off style rules that Prettier owns.
    prettier,
  );
}

export default qaCore;
