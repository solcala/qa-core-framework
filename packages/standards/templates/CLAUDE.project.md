# PROJECT_NAME: Playwright tests on qa-core-framework

This project uses [qa-core-framework](https://github.com/solcala/qa-core-framework). Its conventions apply here;
this file only adds what is specific to this app. Check the framework's `CATALOG.md` before writing a helper: if
the framework has it, use it.

## App

- **URL:** <https://example.com> (override with `BASE_URL`)
- **Environments:** local, staging, … (`QA_ENV` picks `.env.<env>`)
- **Main flows:** <login, checkout, …>

## Test data

- **Roles and accounts:** <which roles exist, where credentials come from (env vars, never committed)>
- **Data we create:** <what tests create and how it's cleaned up>
- **Data we must not touch:** <shared records, demo data>

## Tags

- Framework tags: `@smoke @regression @api @visual @a11y @flaky`
- Section tags for this app: `@<section>`, …

## Local exceptions

List any framework rule this project bends, with the reason (e.g. an `allow` entry in `eslint.config.js`).

- None
