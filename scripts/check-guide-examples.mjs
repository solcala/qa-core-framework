// Fails when a guide's code example no longer matches the playground file it was taken from, so every documented
// example is one that runs in CI. In docs/*.md, a fenced block right after `<!-- example: <path> -->` must be an
// excerpt of that file: each line appears there, in the same order (indentation ignored). A `// …` line skips code.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const dir = 'docs';
const marker = /<!-- example: (\S+) -->\n+```\w*\n([\s\S]*?)\n```/g;
const problems = [];
let checked = 0;

for (const guide of readdirSync(dir).filter((name) => name.endsWith('.md'))) {
  const path = join(dir, guide);
  const text = readFileSync(path, 'utf8');
  const markers = text.match(/<!-- example: /g)?.length ?? 0;
  const examples = [...text.matchAll(marker)];
  if (examples.length !== markers) problems.push(`${path}: an example marker isn't followed by a code block`);

  for (const [, source, code = ''] of examples) {
    checked += 1;
    if (!existsSync(source)) {
      problems.push(`${path}: ${source} doesn't exist`);
      continue;
    }
    const sourceLines = readFileSync(source, 'utf8')
      .split('\n')
      .map((line) => line.trim());
    let from = 0;
    for (const line of code.split('\n').map((codeLine) => codeLine.trim())) {
      if (line === '' || line === '// …') continue;
      const found = sourceLines.indexOf(line, from);
      if (found === -1) {
        problems.push(`${path}: example from ${source} has a line that isn't there (or is out of order):\n    ${line}`);
        break;
      }
      from = found + 1;
    }
  }
}

if (problems.length > 0) {
  console.error(`Guide examples out of date:\n  ${problems.join('\n  ')}`);
  console.error('Copy the example again from the file it names.');
  process.exit(1);
}
console.log(`${String(checked)} guide examples match their playground files.`);
