import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { defineEnv, env, EnvError, z } from '../src/index.js';
import { withEnv } from './helpers.js';

/** A temp folder with the given `.env*` files. */
const dirs: string[] = [];
function envDir(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'qa-core-env-'));
  dirs.push(dir);
  for (const [name, content] of Object.entries(files)) writeFileSync(join(dir, name), content);
  return dir;
}

test.describe('defineEnv', { tag: '@core' }, () => {
  test.afterAll(() => {
    for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
  });

  test('by default reads process.env, loads .env.local, and fills only missing or empty variables', () => {
    const dir = envDir({
      '.env.local': 'QA_CORE_SPEC_FROM_FILE=file\nQA_CORE_SPEC_EMPTY=filled\nQA_CORE_SPEC_REAL=file\n',
    });
    const vars = {
      QA_ENV: undefined,
      QA_CORE_SPEC_FROM_FILE: undefined,
      QA_CORE_SPEC_EMPTY: '  ',
      QA_CORE_SPEC_REAL: 'real',
    };

    withEnv(vars, () => {
      const config = defineEnv(
        { QA_CORE_SPEC_FROM_FILE: env.string(), QA_CORE_SPEC_EMPTY: env.string(), QA_CORE_SPEC_REAL: env.string() },
        { dir },
      );

      expect(config).toEqual({
        QA_CORE_SPEC_FROM_FILE: 'file',
        QA_CORE_SPEC_EMPTY: 'filled',
        QA_CORE_SPEC_REAL: 'real',
      });
      expect(process.env.QA_CORE_SPEC_FROM_FILE).toBe('file');
    });
  });

  test('QA_ENV in a .env file never selects the environment', () => {
    const dir = envDir({ '.env': 'QA_ENV=staging\nNAME=base\n', '.env.staging': 'NAME=staging\n' });
    const source: Record<string, string | undefined> = {};

    defineEnv({ NAME: env.string() }, { dir, source });
    const second = defineEnv({ NAME: env.string() }, { dir, source });

    expect(second.NAME).toBe('base');
    expect(source.QA_ENV).toBeUndefined();
  });

  test('env.url() accepts http(s) only', () => {
    const load = (value: string) => defineEnv({ URL: env.url() }, { dir: envDir({}), source: { URL: value } });

    expect(load('http://localhost:3000').URL).toBe('http://localhost:3000');
    expect(() => load('localhost:3000')).toThrow(EnvError);
    expect(() => load('mailto:qa@example.com')).toThrow(EnvError);
  });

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

  test('a blank QA_ENV selects local and files fill blank values in an injected source', () => {
    const dir = envDir({
      '.env': 'NAME=base\n',
      '.env.local': 'NAME=local\nQA_ENV=staging\n',
      '.env.staging': 'NAME=staging\n',
    });
    const source = { QA_ENV: '  ', NAME: ' ' };

    withEnv({ QA_ENV: 'staging', NAME: 'real' }, () => {
      expect(defineEnv({ NAME: env.string() }, { dir, source })).toEqual({ NAME: 'local' });
      expect(source).toEqual({ QA_ENV: '  ', NAME: 'local' });
      expect(process.env.NAME).toBe('real');
    });
  });

  test('accepts custom schemas and returns only variables declared in the shape', () => {
    const dir = envDir({ '.env': 'TARGET=preview\nEXTRA=from-file\n' });
    const source: Record<string, string | undefined> = {};
    const shape = { TARGET: z.enum(['preview', 'production']) };

    expect(defineEnv(shape, { dir, source })).toEqual({ TARGET: 'preview' });
    expect(source.EXTRA).toBe('from-file');
    expect(() => defineEnv(shape, { dir, source: { TARGET: 'unknown' } })).toThrow(/TARGET:/);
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
    expect(() => defineEnv({ N: env.int() }, { dir: envDir({}), source: { N: '9007199254740993' } })).toThrow(
      /too large/,
    );
  });

  test('env.int() accepts exact integer boundaries and rejects unsafe values or alternate notation', () => {
    const dir = envDir({});
    const load = (raw: string) => defineEnv({ N: env.int() }, { dir, source: { N: raw } }).N;

    expect(load('0')).toBe(0);
    expect(load(String(Number.MAX_SAFE_INTEGER))).toBe(Number.MAX_SAFE_INTEGER);
    expect(load(String(Number.MIN_SAFE_INTEGER))).toBe(Number.MIN_SAFE_INTEGER);
    expect(() => load(String(Number.MIN_SAFE_INTEGER - 1))).toThrow(/too large/);
    for (const raw of ['2.0', '1e3', '0x10']) {
      expect(() => load(raw), raw).toThrow(/whole number/);
    }
  });
});
