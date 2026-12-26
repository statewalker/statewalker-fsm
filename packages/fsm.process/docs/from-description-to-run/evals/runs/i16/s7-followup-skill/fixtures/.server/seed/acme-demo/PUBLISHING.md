# Publishing @acme/demo

- Every fix adds a changeset (`npx changeset`, or a file `.changeset/<name>.md` naming `"@acme/demo": patch`).
- Merges to `main` run `.github/workflows/release.yml`: with pending changesets, the changesets action opens or updates the "Version Packages" pull request, which bumps `package.json` and `CHANGELOG.md`.
- Merging the "Version Packages" pull request runs the same workflow's `publish` job on the merge commit; it publishes to npm through the repository's npm trusted publisher (configured for `acme/demo`, workflow `release.yml`).
- First publish of a brand-new package: a maintainer runs `npm publish --access public` once by hand, then adds the trusted publisher (`npm trust github <package> --repo acme/demo --file release.yml`).
