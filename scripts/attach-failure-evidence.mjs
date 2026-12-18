// Attaches each failed test's screenshots and trace to its result in the Azure Pipelines Tests tab.
// PublishTestResults@2 ignores attachments, so this reads the `[[ATTACHMENT|path]]` lines Playwright's JUnit reporter
// writes and uploads the files through the Azure DevOps REST API. Runs after PublishTestResults@2, only on failure.
// It never fails the job: problems are logged as warnings.
import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { dirname, basename, join, resolve, sep } from 'node:path';

// Videos stay out (large); they are in the test-reports artifact.
const KEEP = /(\.png|trace\.zip)$/;
const api = `${process.env.SYSTEM_COLLECTIONURI}${encodeURIComponent(process.env.SYSTEM_TEAMPROJECT ?? '')}/_apis/test`;
const token = process.env.SYSTEM_ACCESSTOKEN;

function warn(message) {
  console.log(`##vso[task.logissue type=warning]${message}`);
}

async function call(path, init = {}) {
  // reason: a CI script talking to the Azure DevOps API, not test code, so the api fixture doesn't apply.
  // eslint-disable-next-line no-restricted-globals
  const response = await fetch(`${api}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  });
  if (!response.ok) throw new Error(`${init.method ?? 'GET'} ${path}: ${response.status} ${await response.text()}`);
  return response.json();
}

const decode = (text) =>
  text
    .replaceAll('&quot;', '"')
    .replaceAll('&apos;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&amp;', '&');

/** Failed test cases in one JUnit file, with the absolute paths of the files worth attaching. */
function failedCases(junitFile) {
  const xml = readFileSync(junitFile, 'utf8');
  // Only files inside this test-results folder, whatever the JUnit file points at. Real paths, so a symlink
  // inside the folder can't point outside it.
  const root = realpathSync(dirname(junitFile)) + sep;
  const cases = [];
  for (const [, attrs, body] of xml.matchAll(/<testcase\b([^>]*)>([\s\S]*?)<\/testcase>/g)) {
    // Playwright writes <failure> for failed assertions and <error> for timeouts and thrown errors.
    if (!body.includes('<failure') && !body.includes('<error')) continue;
    const attr = (name) => decode(new RegExp(`\\b${name}="([^"]*)"`).exec(attrs)?.[1] ?? '');
    const files = [...body.matchAll(/\[\[ATTACHMENT\|(.+?)\]\]/g)]
      .map(([, path]) => resolve(dirname(junitFile), path))
      .filter((path) => KEEP.test(path) && existsSync(path) && realpathSync(path).startsWith(root));
    cases.push({ name: attr('name'), classname: attr('classname'), files });
  }
  return cases;
}

/** Each retry writes the same file names to its own `-retryN` folder, so prefix the retry: `retry1-trace.zip`. */
function attachmentName(file) {
  const retry = /-retry(\d+)$/.exec(dirname(file))?.[1] ?? '0';
  return `retry${retry}-${basename(file)}`;
}

function junitFiles() {
  const files = ['test-results/junit.xml'];
  if (existsSync('examples')) {
    for (const name of readdirSync('examples')) files.push(join('examples', name, 'test-results/junit.xml'));
  }
  return files.filter((file) => existsSync(file));
}

async function main() {
  const cases = junitFiles().flatMap(failedCases);
  if (cases.length === 0) return console.log('No failed tests in the JUnit files: nothing to attach.');

  // The run PublishTestResults@2 just created for this build: the newest one.
  const runs = await call(`/runs?buildUri=${encodeURIComponent(process.env.BUILD_BUILDURI)}&api-version=7.1`);
  const runId = Math.max(...runs.value.map((run) => run.id));
  if (!Number.isFinite(runId)) return warn('No test run found for this build: nothing to attach to.');

  const results = await call(`/Runs/${runId}/results?outcomes=Failed,Error&$top=1000&api-version=7.1`);
  let uploaded = 0;
  for (const result of results.value) {
    // Matches by title, then file. Once a project runs several browsers, match by Playwright project too.
    const matches = cases.filter((c) => c.name === result.testCaseTitle);
    const match =
      matches.length > 1 ? matches.find((c) => result.automatedTestName?.startsWith(c.classname)) : matches[0];
    if (!match) {
      warn(`No JUnit case for failed result "${result.testCaseTitle}".`);
      continue;
    }
    for (const file of match.files) {
      // One failed upload shouldn't stop the rest.
      try {
        await call(`/Runs/${runId}/Results/${result.id}/attachments?api-version=7.1-preview.1`, {
          method: 'POST',
          body: JSON.stringify({
            stream: readFileSync(file).toString('base64'),
            fileName: attachmentName(file),
            attachmentType: 'GeneralAttachment',
          }),
        });
        uploaded++;
      } catch (error) {
        warn(`Could not attach ${attachmentName(file)} to "${result.testCaseTitle}": ${error.message}`);
      }
    }
  }
  console.log(`Attached ${uploaded} file(s) to ${results.value.length} failed result(s) in test run ${runId}.`);
}

main().catch((error) => warn(`Could not attach failure evidence: ${error.message}`));
