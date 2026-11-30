import type { Project } from '@playwright/test';

/** Where a role's saved session lives: `playwright/.auth/<role>.json` (git-ignored), relative to the working directory. */
export function authStatePath(role = 'user'): string {
  return `playwright/.auth/${role}.json`;
}

/** Options for `withAuth`. */
export interface WithAuthOptions {
  /** Role whose session the projects use. Defaults to `user`. */
  role?: string;
  /** Which files log in and save the session. Defaults to `<role>.setup.ts`. */
  setupMatch?: string | RegExp;
}

/**
 * Adds a setup project that logs in once, and makes each project depend on it and reuse its session.
 * One role per call: for several roles, call it once per group of projects and combine the results.
 *
 * @example
 * projects: withAuth([qaProjects.chromium], { role: 'admin' }) // runs tests/admin.setup.ts first
 */
export function withAuth(projects: Project[], options: WithAuthOptions = {}): Project[] {
  const role = options.role ?? 'user';
  const setupName = `setup:${role}`;
  const setupMatch = options.setupMatch ?? `${role}.setup.ts`;
  const setup: Project = { name: setupName, testMatch: setupMatch };

  return [
    setup,
    ...projects.map((project) => ({
      ...project,
      dependencies: [...new Set([...(project.dependencies ?? []), setupName])],
      // Setup files run once in the setup project, never again in each browser project.
      testIgnore: [...toArray(project.testIgnore), setupMatch],
      use: { ...project.use, storageState: authStatePath(role) },
    })),
  ];
}

function toArray<T>(value: T | T[] | undefined): T[] {
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
}
