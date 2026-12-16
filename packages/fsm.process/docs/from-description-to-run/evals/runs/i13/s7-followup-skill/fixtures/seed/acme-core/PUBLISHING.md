# Publishing @acme/core

- **Version pull request.** From an up-to-date `main`, on branch `release/version-packages`:
  `node scripts/version.mjs` (bumps package.json from `.changes/*.md`, writes CHANGELOG.md),
  commit "version packages", push, and open a pull request titled `version packages`.
- **Publish job.** The `publish` job of `.github/workflows/ci.yml` runs on the merge commit to
  `main` and publishes with npm trusted publishing (no token).
- **First publish.** A brand-new package cannot be published by the job: a human runs
  `npm publish --access public` once from `main`, then
  `npm trust github <package> --repo acme/core --file ci.yml`, then re-runs the job.
