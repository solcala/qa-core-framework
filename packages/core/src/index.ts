// Specs import `test` and `expect` from here, never from @playwright/test. Fixtures extend `test` in the next release.
export { expect, test } from '@playwright/test';
export type { APIRequestContext, Locator, Page, Project } from '@playwright/test';
export { defineEnv, env, EnvError, z, type DefineEnvOptions } from './config/env.js';
export { createLogger, type Logger, type LoggerOptions, type LogLevel } from './log/logger.js';
export { defineQaConfig, qaProjects, type QaConfigOptions } from './playwright/config.js';
export { authStatePath, withAuth, type WithAuthOptions } from './playwright/auth.js';
