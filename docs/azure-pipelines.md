# Azure Pipelines

The repo runs the same checks on two CI systems:

- **GitHub Actions** (`.github/workflows/ci.yml`): the required check. Package publishing will run there too, never
  on Azure.
- **Azure Pipelines** (`azure-pipelines.yml`): runs the same checks, so the framework is proven on both and projects
  can copy either setup.

Both call the same npm scripts and use the same Playwright container, so a check is added once in `package.json` and
then listed as a step in each file.

## Set it up (once, in the Azure DevOps portal)

1. **Install the Azure Pipelines app on GitHub:** in Azure DevOps, go to **Pipelines → New pipeline → GitHub (YAML)**
   and pick `solcala/qa-core-framework`. When asked, install the **Azure Pipelines** GitHub App for that repo only.
   The app lets Azure read the repo and post the run's result on each pull request.
2. **Use the file from the repo:** choose **Existing Azure Pipelines YAML file**, branch `main` (or this PR's branch
   while testing), path `/azure-pipelines.yml`.
3. **Run it**, then **rename** the pipeline (⋯ → Rename) to `qa-core-framework CI`.
4. **Fork builds:** in the pipeline's **Edit → ⋯ → Triggers → Pull request validation**, leave "Make secrets available
   to builds of forks" **off**, so an outside PR can never read secrets.

Capacity: the project is private, with 1 Microsoft-hosted parallel job and 1,800 minutes a month (60 minutes max per
job). One run takes a few minutes, and a new push to a PR cancels the older run. A brand-new organization may have
**no** hosted jobs until it requests Microsoft's free grant (the "Azure DevOps Parallelism Request" form, a few
business days); runs then fail with "No hosted parallelism has been purchased or granted".

## Read a run

- **Summary:** each step with its log. A red step shows the command's output.
- **Tests tab:** every test case with pass/fail, duration and the error, from the JUnit files the specs write in CI.
  It keeps history, so you can see when a test started failing. In the example projects, a failed test has its
  screenshots and trace under **Attachments**, named by attempt (`retry1-trace.zip`; traces start at the first retry).
- **Open a trace:** download `retry1-trace.zip` and run `npx playwright show-trace retry1-trace.zip`, or drop it on
  [trace.playwright.dev](https://trace.playwright.dev), which opens it locally in the browser without uploading it.
- **Artifacts:** `test-reports-<attempt>` with the HTML reports, traces and screenshots, kept only when a run fails.
  Download it and open the report for the tests that failed: `playwright-report/index.html` for the unit specs,
  `examples/<name>/playwright-report/index.html` for an example project (e.g. `examples/playground`).
- **On GitHub:** the PR's checks list shows the Azure pipeline as `<organization>.<pipeline name>` (here
  `solcala.qa-core-framework CI`) next to GitHub Actions' "CI / checks".
