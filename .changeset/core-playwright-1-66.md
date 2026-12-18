---
'@solcala/qa-core': minor
---

Require Playwright 1.66.0 (peer dependency, pinned exactly). Projects update `@playwright/test` to 1.66.0, or remove
their own entry and let npm install the peer, and move their CI container to
`mcr.microsoft.com/playwright:v1.66.0-noble`.
