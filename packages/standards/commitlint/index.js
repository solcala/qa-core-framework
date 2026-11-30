// @ts-check
import conventional from '@commitlint/config-conventional';

/** Conventional commits (feat, fix, chore, …), shared by every qa-core-framework project. */
export default {
  ...conventional,
  rules: {
    ...conventional.rules,
    // Allow long URLs and stack traces in commit bodies.
    'body-max-line-length': [0],
  },
};
