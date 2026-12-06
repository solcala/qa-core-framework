// `npm run try -- <feature> [playwright flags]`: runs tests/<feature>.spec.ts, prints the result, then opens the
// HTML report. Extra flags go to `playwright test`, e.g. `--headed`, `--trace on`, `--ui`, `--debug`.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = import.meta.dirname;
const features = readdirSync(join(root, 'tests'))
  .filter((file) => file.endsWith('.spec.ts'))
  .map((file) => file.replace('.spec.ts', ''));
const [feature, ...flags] = process.argv.slice(2);

if (!feature || !features.includes(feature)) {
  console.error(`Usage: npm run try -- <feature> [playwright flags]\nFeatures: ${features.join(', ')}`);
  process.exit(1);
}

/** @param {string[]} args */
const playwright = (args) =>
  spawnSync('npx', ['playwright', ...args], {
    cwd: root,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  }).status ?? 1;

const status = playwright(['test', `tests/${feature}.spec.ts`, ...flags]);
console.log(status === 0 ? `\n✔ ${feature}: passed` : `\n✘ ${feature}: failed (exit ${String(status)})`);

// The report server runs until Ctrl+C; keep the test result as the exit code. Skip it where nobody can look.
// `--ui` and `--debug` are interactive already, so no report after them.
const interactive = flags.some((flag) => flag === '--ui' || flag === '--debug');
if (process.stdout.isTTY && !process.env.CI && !interactive) {
  process.on('SIGINT', () => process.exit(status));
  console.log('Opening the HTML report (Ctrl+C to stop)…');
  playwright(['show-report']);
}
process.exit(status);
