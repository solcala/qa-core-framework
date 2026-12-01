import { defineQaConfig, qaProjects, withAuth } from '@solcala/qa-core';
import { config } from './env.js';

export default defineQaConfig({
  baseURL: config.BASE_URL,
  // `tests/admin.setup.ts` logs in once; every spec reuses the saved session.
  projects: withAuth([qaProjects.chromium], { role: 'admin' }),
  webServer: {
    command: 'node app/server.mjs',
    url: new URL('/health', config.BASE_URL).href,
    reuseExistingServer: !process.env.CI,
    // The demo app gets the same settings as the tests.
    env: {
      PORT: new URL(config.BASE_URL).port,
      ADMIN_USER: config.ADMIN_USER,
      ADMIN_PASSWORD: config.ADMIN_PASSWORD,
    },
  },
});
