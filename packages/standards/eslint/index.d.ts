import type { Linter } from 'eslint';

export interface QaCoreOptions {
  /** Folder that holds the project's tsconfig.json. Pass `import.meta.dirname`. Defaults to `process.cwd()`. */
  tsconfigRootDir?: string;
  /**
   * Imports to allow even though the framework wraps them, e.g. `['@faker-js/faker']`, or `'fetch'` for the global.
   * Add a `// reason:` comment next to every entry.
   */
  allow?: string[];
  /** Extra glob patterns to ignore. */
  ignores?: string[];
}

export declare const RESTRICTED_IMPORTS: { name: string; message: string }[];

export declare function qaCore(options?: QaCoreOptions): Linter.Config[];

export default qaCore;
