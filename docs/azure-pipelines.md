# Azure Pipelines

The repo runs the same checks on two CI systems:

- **GitHub Actions** (`.github/workflows/ci.yml`): the required check, and the only one that publishes packages.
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
  It keeps history, so you can see when a test started failing.
- **Artifacts:** `test-reports-<attempt>` with the HTML reports, traces and screenshots, kept only when a run fails.
  Download it and open `playwright-report/index.html`.
- **On GitHub:** the PR's checks list shows the Azure pipeline (usually "qa-core-framework CI" plus the job name)
  next to GitHub Actions' "CI / checks".

## Concepts, mapped to GitHub Actions

| Azure Pipelines | GitHub Actions | In this repo |
| --- | --- | --- |
| `trigger` | `on.push` | Pushes to `main` |
| `pr` | `on.pull_request` | PRs to `main`; `autoCancel` stops older runs |
| `pool.vmImage` | `runs-on` | `ubuntu-latest` |
| `container` | `container` | The Playwright image, same tag as `@playwright/test` |
| `variables` | `env` | `CI`, `HUSKY` |
| Secret variables (portal) | Repository secrets | None yet |
| `jobs` / `steps` | `jobs` / `steps` | One job, `checks` |
| `script` | `run` | Every npm script |
| `task` | `uses` (an action) | `PublishTestResults@2` |
| `condition` | `if` | Commitlint only on PRs, reports only on failure |
| `publish` (pipeline artifact) | `actions/upload-artifact` | Test reports on failure |
| Predefined variables (`Build.Reason`, `System.PullRequest.*`) | `github.*` context | PR base branch and head commit for commitlint |
| `##vso[task.setvariable]` (logging command) | `$GITHUB_OUTPUT` | Tells the upload step whether reports exist |

## Next things to learn here

- **Caching** npm downloads with the `Cache@2` task: set the variable `npm_config_cache: $(Pipeline.Workspace)/.npm`
  and cache that path, to speed up `npm ci`.
- **Stages** (build → test → deploy) and **environments** with approvals: the release pipeline pattern.
- **Templates** (`template:`) to share steps between pipelines: how the v0.2 project template will work.
- **Making Azure a required check** on `main` once it has been green for a while.
