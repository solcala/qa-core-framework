import { qaCore } from '@solcala/qa-core-standards/eslint';

// No `allow` list: the playground follows the same rules as a portfolio project.
export default qaCore({ tsconfigRootDir: import.meta.dirname });
