import { defineQaConfig, qaProjects, withAuth } from '@solcala/qa-core';
import { config } from './env.js';

const baseUrl = new URL(config.BASE_URL);
// The demo app listens on BASE_URL's port (URL drops default ports, so fill them back in).
const port = baseUrl.port || (baseUrl.protocol === 'https:' ? '443' : '80');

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
      PORT: port,
      ADMIN_USER: config.ADMIN_USER,
      ADMIN_PASSWORD: config.ADMIN_PASSWORD,
    },
  },
});
