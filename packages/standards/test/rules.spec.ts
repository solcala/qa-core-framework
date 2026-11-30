import { expect, test } from '@playwright/test';
import { ESLint } from 'eslint';
import { RESTRICTED_IMPORTS, qaCore, type QaCoreOptions } from '../eslint/index.js';

type Finding = { rule: string | null; message: string };

/** Lints a snippet as if it lived at `filePath` in a project using the shared config. */
async function lint(code: string, filePath: string, options: QaCoreOptions = {}): Promise<Finding[]> {
  const eslint = new ESLint({
    cwd: import.meta.dirname,
    overrideConfigFile: true,
    overrideConfig: qaCore({ tsconfigRootDir: import.meta.dirname, ...options }),
  });
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map(({ ruleId, message }) => ({ rule: ruleId, message }));
}

const rules = (findings: Finding[]): (string | null)[] => findings.map((finding) => finding.rule);

test.describe('qaCore guardrails', { tag: '@standards' }, () => {
  for (const { name, message } of RESTRICTED_IMPORTS) {
    test(`blocks importing ${name} and names the replacement`, async () => {
      const findings = await lint(`import lib from '${name}';\nexport default lib;\n`, 'src/sample.js');

      expect(findings).toContainEqual({ rule: 'no-restricted-imports', message: expect.stringContaining(message) });
    });
  }

  test('blocks the global fetch', async () => {
    const findings = await lint(`export const load = () => fetch('/api');\n`, 'src/sample.js');

    expect(rules(findings)).toContain('no-restricted-globals');
  });

  test('`allow` re-enables a blocked import or global', async () => {
    const findings = await lint(
      `import { faker } from '@faker-js/faker';\nexport const load = () => fetch(faker.internet.url());\n`,
      'src/sample.js',
      { allow: ['@faker-js/faker', 'fetch'] },
    );

    expect(findings).toEqual([]);
  });

  test('blocks `expect` in page objects but allows it in specs', async () => {
    const code = `import { expect } from '@solcala/qa-core';\nexport default expect;\n`;

    expect(rules(await lint(code, 'pages/LoginPage.js'))).toContain('no-restricted-imports');
    expect(rules(await lint(code, 'src/helpers.js'))).not.toContain('no-restricted-imports');
  });

  test('blocks imports from another example project', async () => {
    const findings = await lint(
      `import { TodoPage } from '../../examples/todomvc/pages/TodoPage.js';\nexport default TodoPage;\n`,
      'src/sample.js',
    );

    expect(findings).toContainEqual({
      rule: 'no-restricted-imports',
      message: expect.stringContaining('never import from each other'),
    });
  });

  test('applies the Playwright rules to specs', async () => {
    const findings = await lint(
      [
        `import { test } from '@solcala/qa-core';`,
        `test.only('waits', async ({ page }) => {`,
        `  await page.waitForTimeout(1000);`,
        `  await page.waitForLoadState('networkidle');`,
        `});`,
        ``,
      ].join('\n'),
      'tests/sample.spec.js',
    );

    expect(rules(findings)).toEqual(
      expect.arrayContaining([
        'playwright/no-focused-test',
        'playwright/no-wait-for-timeout',
        'playwright/no-networkidle',
      ]),
    );
  });
});
