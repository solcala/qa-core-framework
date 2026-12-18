// Fails when a CI file's Playwright container tag differs from the installed @playwright/test version.
// Dependabot bumps the npm package but can't update container tags, so this keeps the two in sync.
// Checks every GitHub Actions workflow and the Azure Pipelines file.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const installed = JSON.parse(readFileSync('node_modules/@playwright/test/package.json', 'utf8')).version;
const dir = '.github/workflows';
const files = readdirSync(dir)
  .filter((name) => /\.ya?ml$/.test(name))
  .map((name) => join(dir, name));
if (existsSync('azure-pipelines.yml')) files.push('azure-pipelines.yml');
const mismatches = [];

for (const file of files) {
  const text = readFileSync(file, 'utf8');
  for (const match of text.matchAll(/mcr\.microsoft\.com\/playwright:v(\d+\.\d+\.\d+)/g)) {
    if (match[1] !== installed) mismatches.push(`${file}: image v${match[1]}`);
  }
}

if (mismatches.length > 0) {
  console.error(`@playwright/test is ${installed}, but these CI images differ:\n  ${mismatches.join('\n  ')}`);
  console.error(`Update them to mcr.microsoft.com/playwright:v${installed}-noble.`);
  process.exit(1);
}
console.log(`Playwright container images match @playwright/test ${installed}.`);
