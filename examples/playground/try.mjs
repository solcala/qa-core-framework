// `npm run try -- <feature>`: runs tests/<feature>.spec.ts, then opens the HTML report.
import { existsSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const features = readdirSync('tests')
  .filter((file) => file.endsWith('.spec.ts'))
  .map((file) => file.replace('.spec.ts', ''));
const [feature] = process.argv.slice(2);

if (!feature || !existsSync(`tests/${feature}.spec.ts`)) {
  console.error(`Usage: npm run try -- <feature>\nFeatures: ${features.join(', ')}`);
  process.exit(1);
}

/** @param {string[]} args */
const playwright = (args) =>
  spawnSync('npx', ['playwright', ...args], { stdio: 'inherit', shell: process.platform === 'win32' }).status ?? 1;

const status = playwright(['test', `tests/${feature}.spec.ts`]);
playwright(['show-report']);
process.exit(status);
