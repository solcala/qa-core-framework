import { expect, test } from '@playwright/test';
import { ESLint } from 'eslint';
import { RESTRICTED_IMPORTS, qaCore, type QaCoreOptions } from '../eslint/index.js';

type Finding = { rule: string | null; message: string };

/** Snippets are linted as if they lived here; its tsconfig.json gives `.ts` files real type information. */
const FIXTURE_ROOT = `${import.meta.dirname}/fixtures`;

/** Lints a snippet as if it lived at `filePath` in a project using the shared config. */
async function lint(code: string, filePath: string, options: QaCoreOptions = {}): Promise<Finding[]> {
  const eslint = new ESLint({
    cwd: FIXTURE_ROOT,
    overrideConfigFile: true,
    overrideConfig: qaCore({ tsconfigRootDir: FIXTURE_ROOT, ...options }),
  });
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map(({ ruleId, message }) => ({ rule: ruleId, message }));
}

const rules = (findings: Finding[]): (string | null)[] => findings.map((finding) => finding.rule);

const restricted = (text: string) => ({ rule: 'no-restricted-imports', message: expect.stringContaining(text) });

test.describe('qaCore guardrails', { tag: '@standards' }, () => {
  for (const { name, message } of RESTRICTED_IMPORTS) {
    test(`blocks importing ${name} and names the replacement`, async () => {
      const findings = await lint(`import lib from '${name}';\nexport default lib;\n`, 'src/sample.ts');

      expect(findings).toContainEqual(restricted(message));
    });
  }

  test('blocks the global fetch and names the replacement', async () => {
    const findings = await lint(`export const load = () => fetch('/api');\n`, 'src/sample.ts');

    expect(findings).toContainEqual({
      rule: 'no-restricted-globals',
      message: expect.stringContaining('`api` fixture'),
    });
  });

  test('`allow` re-enables only the listed imports and globals', async () => {
    const code = [
      `import { faker } from '@faker-js/faker';`,
      `import axios from 'axios';`,
      `export const load = () => fetch(faker.internet.url());`,
      `export default axios;`,
      ``,
    ].join('\n');

    const findings = await lint(code, 'src/sample.js', { allow: ['@faker-js/faker'] });
    expect(findings).not.toContainEqual(restricted('`faker` fixture'));
    expect(findings).toContainEqual(restricted('`api` fixture'));
    expect(rules(findings)).toContain('no-restricted-globals');

    const allAllowed = await lint(code, 'src/sample.js', { allow: ['@faker-js/faker', 'axios', 'fetch'] });
    expect(allAllowed).toEqual([]);
  });

  test('blocks `expect` in page objects but allows it in specs', async () => {
    const code = `import { expect } from '@solcala/qa-core';\nexport default expect;\n`;

    expect(await lint(code, 'pages/LoginPage.ts')).toContainEqual(restricted('Page objects hold locators'));
    expect(rules(await lint(code, 'tests/login.spec.ts'))).not.toContain('no-restricted-imports');
  });

  test('blocks `expect` from @playwright/test in page objects even when that import is allowed', async () => {
    const code = `import { expect } from '@playwright/test';\nexport default expect;\n`;
    const findings = await lint(code, 'pages/LoginPage.ts', { allow: ['@playwright/test'] });

    expect(findings).toContainEqual(restricted('Page objects hold locators'));
  });

  test('blocks default and namespace imports of @playwright/test in page objects (they expose `expect`)', async () => {
    for (const code of [
      `import pw from '@playwright/test';\nexport const check = pw.expect;\n`,
      `import * as pw from '@playwright/test';\nexport const check = pw.expect;\n`,
    ]) {
      const findings = await lint(code, 'pages/LoginPage.ts', { allow: ['@playwright/test'] });

      expect(findings, code).toContainEqual(restricted('Page objects hold locators'));
    }
  });

  test('blocks assertions in page objects through test.expect and dynamic loads, even when allowed', async () => {
    const options = { allow: ['@playwright/test'] };
    for (const code of [
      `import { test } from '@playwright/test';\nexport const check = () => test.expect(1).toBe(1);\n`,
      `export const load = () => import('@playwright/test');\n`,
      `export const load = () => import('@solcala/qa-core');\n`,
    ]) {
      const findings = await lint(code, 'pages/LoginPage.js', options);

      expect(findings, code).toContainEqual({
        rule: 'no-restricted-syntax',
        message: expect.stringContaining('Page objects hold locators'),
      });
    }

    const step = `import { test } from '@solcala/qa-core';\nexport const open = () => test.step('open', () => {});\n`;
    expect(await lint(step, 'pages/LoginPage.js')).toEqual([]);
  });

  test('blocks import() and require() of another example project', async () => {
    const findings = await lint(
      `export const a = () => import('../../examples/todomvc/pages/TodoPage.js');\n` +
        `export const b = require('../../examples/todomvc/pages/TodoPage.js');\n` +
        `export const c = () => import('./pages/TodoPage.js');\n`,
      'src/sample.js',
    );

    const syntax = findings.filter((finding) => finding.rule === 'no-restricted-syntax');
    expect(syntax).toEqual([
      { rule: 'no-restricted-syntax', message: expect.stringContaining('never import from each other') },
      { rule: 'no-restricted-syntax', message: expect.stringContaining('never import from each other') },
    ]);
  });

  for (const { name, message } of RESTRICTED_IMPORTS) {
    test(`blocks loading ${name} with import() or require()`, async () => {
      const findings = await lint(
        `export const lazy = () => import('${name}');\nexport const eager = require('${name}');\n`,
        'src/sample.js',
      );
      const syntax = findings.filter((finding) => finding.rule === 'no-restricted-syntax');

      expect(syntax).toHaveLength(2);
      expect(syntax.every((finding) => finding.message.includes(message))).toBe(true);
    });
  }

  test('`allow` also lifts the import() / require() ban for that module only', async () => {
    const findings = await lint(
      `export const a = () => import('@faker-js/faker');\nexport const b = () => import('axios');\n`,
      'src/sample.js',
      { allow: ['@faker-js/faker'] },
    );

    expect(findings).toEqual([{ rule: 'no-restricted-syntax', message: expect.stringContaining('`api` fixture') }]);
  });

  test('blocks imports from another example project', async () => {
    const findings = await lint(
      `import { TodoPage } from '../../examples/todomvc/pages/TodoPage.js';\nexport default TodoPage;\n`,
      'src/sample.js',
    );

    expect(findings).toContainEqual(restricted('never import from each other'));
  });

  test('applies the Playwright rules to *.spec.ts files', async () => {
    const findings = await lint(
      [
        `import { test } from '@solcala/qa-core';`,
        `test.only('waits', async ({ page }) => {`,
        `  await page.waitForTimeout(1000);`,
        `  await page.waitForLoadState('networkidle');`,
        `});`,
        ``,
      ].join('\n'),
      'src/sample.spec.ts',
    );

    expect(rules(findings)).toEqual(
      expect.arrayContaining([
        'playwright/no-focused-test',
        'playwright/no-wait-for-timeout',
        'playwright/no-networkidle',
      ]),
    );
  });

  test('type-checks TypeScript files with the strict rules', async () => {
    const findings = await lint(
      `const value: any = JSON.parse('1');\nexport const n = value.count;\n`,
      'src/sample.ts',
    );

    expect(rules(findings)).toEqual(
      expect.arrayContaining(['@typescript-eslint/no-explicit-any', '@typescript-eslint/no-unsafe-member-access']),
    );
  });
});
