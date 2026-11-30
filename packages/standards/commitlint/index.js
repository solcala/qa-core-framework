// @ts-check
import conventional from '@commitlint/config-conventional';

/** Conventional commits (feat, fix, chore, …), shared by every qa-core-framework project. */
export default {
  ...conventional,
  // Dependabot writes "chore(deps): Bump x from 1 to 2" (capital B), which fails subject-case.
  ignores: [(/** @type {string} */ message) => /^\w+(\([\w-]+\))?: Bump /.test(message)],
  rules: {
    ...conventional.rules,
    // Allow long URLs and stack traces in commit bodies.
    'body-max-line-length': [0],
  },
};
