// Fails when a guide's code example no longer matches the playground file it was taken from, so every documented
// example is one that runs in CI. In docs/*.md, a fenced block right after `<!-- example: <path> -->` must be an
// excerpt of that file: each line appears there, in the same order (indentation ignored). A `// …` line skips code.
import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { join, sep } from 'node:path';

const repoRoot = join(import.meta.dirname, '..');
const dir = join(repoRoot, 'docs');
// Examples may only come from the playground; real paths, so `..` and symlinks can't point elsewhere.
const playground = realpathSync(join(repoRoot, 'examples/playground')) + sep;
// The closing fence must be a whole line (only spaces after the backticks), as in Markdown.
const marker = /<!-- example: (\S+) -->\n+```\w*\n([\s\S]*?)\n```[ \t]*(?=\n|$)/g;
const problems = [];
let checked = 0;

for (const guide of readdirSync(dir).filter((name) => name.endsWith('.md'))) {
  const path = join('docs', guide);
  const text = readFileSync(join(dir, guide), 'utf8').replaceAll('\r\n', '\n');
  const markers = text.match(/<!-- example: /g)?.length ?? 0;
  const examples = [...text.matchAll(marker)];
  if (examples.length !== markers) problems.push(`${path}: an example marker isn't followed by a code block`);

  for (const [, source, code = ''] of examples) {
    checked += 1;
    const file = join(repoRoot, source);
    if (!existsSync(file)) {
      problems.push(`${path}: ${source} doesn't exist`);
      continue;
    }
    if (!realpathSync(file).startsWith(playground)) {
      problems.push(`${path}: ${source} is outside examples/playground`);
      continue;
    }
    const sourceLines = readFileSync(file, 'utf8')
      .replaceAll('\r\n', '\n')
      .split('\n')
      .map((line) => line.trim());
    const lines = code
      .split('\n')
      .map((codeLine) => codeLine.trim())
      .filter((line) => line !== '' && line !== '// …');
    if (lines.length === 0) problems.push(`${path}: example from ${source} has no code to check`);
    let from = 0;
    for (const line of lines) {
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
