import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse } from 'dotenv';
import { z } from 'zod';

export { z };

const TRUTHY = ['true', '1', 'yes', 'on'];
const FALSY = ['false', '0', 'no', 'off'];

/** Zod helpers for common env var shapes. Values are trimmed first; an empty string counts as unset. */
export const env = {
  string: () => z.string(),
  /** `true/1/yes/on` or `false/0/no/off`, any case. */
  bool: () => z.stringbool({ truthy: TRUTHY, falsy: FALSY }),
  url: () => z.url(),
  int: () =>
    z
      .string()
      .regex(/^-?\d+$/, 'Expected a whole number')
      .transform((value) => Number(value)),
};

export interface DefineEnvOptions {
  /** Folder holding the `.env` files. Defaults to `process.cwd()`. */
  dir?: string;
  /** Variables source; real variables win over files. Defaults to `process.env`, which also receives file values. */
  source?: Record<string, string | undefined>;
}

/** Thrown when env vars are missing or invalid; lists every problem at once. */
export class EnvError extends Error {
  override name = 'EnvError';
}

/**
 * Loads `.env`, then `.env.<QA_ENV>` (default `local`), validates against `shape`, and returns typed values.
 * Variables already set in the environment win over the files. Throws one `EnvError` listing every problem.
 *
 * @example
 * const config = defineEnv({ BASE_URL: env.url(), HEADLESS: env.bool().default(true) });
 */
export function defineEnv<Shape extends z.ZodRawShape>(
  shape: Shape,
  options: DefineEnvOptions = {},
): z.infer<z.ZodObject<Shape>> {
  const dir = options.dir ?? process.cwd();
  const source = options.source ?? process.env;
  const qaEnv = clean(source.QA_ENV) ?? 'local';

  const fromFiles = { ...readEnvFile(resolve(dir, '.env')), ...readEnvFile(resolve(dir, `.env.${qaEnv}`)) };
  for (const [key, value] of Object.entries(fromFiles)) {
    if (clean(source[key]) === undefined) source[key] = value;
  }

  const values: Record<string, string | undefined> = {};
  for (const key of Object.keys(shape)) values[key] = clean(source[key]);

  const result = z.object(shape).safeParse(values);
  if (!result.success) {
    const problems = result.error.issues.map((issue) => `  - ${issue.path.join('.') || '(root)'}: ${issue.message}`);
    throw new EnvError(`Invalid environment (QA_ENV=${qaEnv}):\n${problems.join('\n')}`);
  }
  return result.data;
}

function readEnvFile(path: string): Record<string, string> {
  return existsSync(path) ? parse(readFileSync(path)) : {};
}

function clean(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed === '' ? undefined : trimmed;
}
