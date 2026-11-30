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

/** Applies even when a project allows `@playwright/test`. */
const NO_ASSERTIONS_IN_PAGES = [CORE, '@playwright/test'].map((name) => ({
  name,
  importNames: ['expect'],
  message: PAGES_MESSAGE,
}));

const NO_CROSS_PROJECT = {
  group: ['**/examples/**', '@examples/*'],
  message: 'Projects never import from each other. Move shared code into the framework.',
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
