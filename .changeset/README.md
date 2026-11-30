# Changesets

Every PR that changes a published package (`packages/*`) adds a changeset: run `npm run changeset`, pick the
packages, pick the bump (patch, minor, major) and write one line for the changelog. The release workflow turns the
changesets into version bumps and changelog entries.
