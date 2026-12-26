# Publishing

- **Version pull request.** After each merge to `main`, the `release` workflow opens or updates a pull request titled "Version Packages" on the branch `changeset-release/main`: it bumps the version and writes `CHANGELOG.md`. Nothing has to be added to a pull request for this.
- **Publish.** Merging it runs the job `publish` of `.github/workflows/release.yml`, with npm trusted publishing (no token).
- **A first publish.** npm accepts no trusted publisher for a package it does not have, so the job would get a 404. A maintainer first runs `npm publish --access public` once from a clean clone of `main`, then `npm trust github @acme/strkit --repo acme/strkit --file release.yml`, and only then merges the version pull request.
