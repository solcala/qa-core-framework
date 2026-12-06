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

Capacity: the project is private, with 1 Microsoft-hosted parallel job and 1,800 minutes a month. One run takes a
few minutes. Docs-only changes don't start a run, and a new push to a PR cancels the older run.

## Read a run

- **Summary:** each step with its log. A red step shows the command's output.
- **Tests tab:** every spec with pass/fail, duration and the error, from the JUnit files the specs write in CI.
  It keeps history, so you can see when a test started failing.
- **Artifacts:** the HTML report, kept only when a run fails. Download it and open `index.html`.
- **On GitHub:** the PR's checks list shows "qa-core-framework CI" next to GitHub Actions' `checks`.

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
| `condition` | `if` | Commitlint only on PRs, report only on failure |
| `publish` (pipeline artifact) | `actions/upload-artifact` | HTML report on failure |
| Predefined variables (`Build.Reason`, `System.PullRequest.targetBranchName`) | `github.*` context | PR base branch for commitlint |

## Next things to learn here

- **Caching** `~/.npm` with the `Cache@2` task, to speed up `npm ci`.
- **Stages** (build → test → deploy) and **environments** with approvals: the release pipeline pattern.
- **Templates** (`template:`) to share steps between pipelines: how the v0.2 project template will work.
- **Making Azure a required check** on `main` once it has been green for a while.
