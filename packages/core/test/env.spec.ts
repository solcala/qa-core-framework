import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { defineEnv, env, EnvError } from '../src/index.js';

/** A temp folder with the given `.env*` files. */
function envDir(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'qa-core-env-'));
  for (const [name, content] of Object.entries(files)) writeFileSync(join(dir, name), content);
  return dir;
}

test.describe('defineEnv', { tag: '@core' }, () => {
  test('loads .env, then .env.<QA_ENV>, and real variables win', () => {
    const dir = envDir({
      '.env': 'BASE_URL=https://local.test\nUSER_NAME=from-env\nTOKEN=file-token\n',
      '.env.staging': 'BASE_URL=https://staging.test\n',
    });
    const source: Record<string, string | undefined> = { QA_ENV: 'staging', TOKEN: 'real-token' };

    const config = defineEnv({ BASE_URL: env.url(), USER_NAME: env.string(), TOKEN: env.string() }, { dir, source });

    expect(config).toEqual({ BASE_URL: 'https://staging.test', USER_NAME: 'from-env', TOKEN: 'real-token' });
    expect(source.USER_NAME).toBe('from-env');
  });

  test('throws one error listing every missing or invalid variable', () => {
    const source = { BASE_URL: 'not a url', RETRIES: 'two' };

    const load = () =>
      defineEnv({ BASE_URL: env.url(), RETRIES: env.int(), API_KEY: env.string() }, { dir: envDir({}), source });

    expect(load).toThrow(EnvError);
    expect(load).toThrow(/QA_ENV=local[\s\S]*BASE_URL[\s\S]*RETRIES[\s\S]*API_KEY/);
  });

  test('trims values and treats empty strings as unset', () => {
    const source = { NAME: '  qa  ', EMPTY: '   ' };

    const config = defineEnv(
      { NAME: env.string(), EMPTY: env.string().default('fallback') },
      { dir: envDir({}), source },
    );

    expect(config).toEqual({ NAME: 'qa', EMPTY: 'fallback' });
  });

  const bools: [string, boolean][] = [
    ['true', true],
    ['1', true],
    ['YES', true],
    ['on', true],
    ['false', false],
    ['0', false],
    ['No', false],
    ['off', false],
  ];
  for (const [raw, parsed] of bools) {
    test(`env.bool() reads "${raw}" as ${String(parsed)}`, () => {
      const config = defineEnv({ FLAG: env.bool() }, { dir: envDir({}), source: { FLAG: raw } });

      expect(config.FLAG).toBe(parsed);
    });
  }

  test('env.bool() rejects other words, and env.int() parses whole numbers', () => {
    expect(() => defineEnv({ FLAG: env.bool() }, { dir: envDir({}), source: { FLAG: 'maybe' } })).toThrow(EnvError);
    expect(defineEnv({ N: env.int() }, { dir: envDir({}), source: { N: '-3' } }).N).toBe(-3);
  });
});
