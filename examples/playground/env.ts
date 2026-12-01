import { defineEnv, env } from '@solcala/qa-core';

/**
 * Typed settings for the playground. Defaults work out of the box; override any of them in
 * `.env.local` (git-ignored) or the shell, e.g. `ADMIN_USER=sol`. See `.env.example`.
 */
export const config = defineEnv(
  {
    BASE_URL: env.url().default('http://localhost:3100'),
    ADMIN_USER: env.string().default('admin'),
    ADMIN_PASSWORD: env.string().default('playground'),
  },
  { dir: import.meta.dirname },
);
