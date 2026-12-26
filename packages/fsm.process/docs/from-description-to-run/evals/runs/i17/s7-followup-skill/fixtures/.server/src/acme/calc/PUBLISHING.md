# Publishing @acme/calc

- **Version pull request**: on a branch, bump `version` in `package.json` (minor for features, patch for fixes only), add a `CHANGELOG.md` entry listing the merged pull requests, and open a pull request titled exactly `Version packages`.
- **Publish job**: merging `Version packages` runs the `publish` workflow (`.github/workflows/release.yml`) on the merge commit; it publishes with npm trusted publishing.
- **First publish**: a brand-new package cannot be published by the workflow. A maintainer runs `npm publish --access public` once, then `npm trust github <package> --repo acme/calc`.
