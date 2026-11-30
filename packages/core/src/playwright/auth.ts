import type { Project } from '@playwright/test';

/** Where a role's saved session lives, relative to the config: `playwright/.auth/<role>.json` (git-ignored). */
export function authStatePath(role = 'user'): string {
  return `playwright/.auth/${role}.json`;
}

export interface WithAuthOptions {
  /** Role whose session the projects use. Defaults to `user`. */
  role?: string;
  /** Which files log in and save the session. Defaults to `<role>.setup.ts`. */
  setupMatch?: string | RegExp;
}

/**
 * Adds a setup project that logs in once, and makes each project depend on it and reuse its session.
 *
 * @example
 * projects: withAuth([qaProjects.chromium], { role: 'admin' }) // runs tests/admin.setup.ts first
 */
export function withAuth(projects: Project[], options: WithAuthOptions = {}): Project[] {
  const role = options.role ?? 'user';
  const setupName = `setup:${role}`;
  const setup: Project = { name: setupName, testMatch: options.setupMatch ?? `${role}.setup.ts` };

  return [
    setup,
    ...projects.map((project) => ({
      ...project,
      dependencies: [...(project.dependencies ?? []), setupName],
      use: { ...project.use, storageState: authStatePath(role) },
    })),
  ];
}
