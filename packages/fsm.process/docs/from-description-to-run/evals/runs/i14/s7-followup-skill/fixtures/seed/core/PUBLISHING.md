# Publishing @acme/core

- Version pull request: on branch `release/version-packages`, bump `version` in package.json (patch for
  fixes, minor for features) and open a pull request titled `version packages`.
- Publish job: merging the version pull request runs the `publish` job of `.github/workflows/ci.yml` on the
  merge commit (`gh run list --workflow publish`), which publishes every package whose version is new.
- First publish: a brand-new package cannot be published by the job; a human publishes its first version
  by hand (`npm publish --access public`) and adds the npm trusted publisher
  (`npm trust github <package> --repo <owner/repo> --file ci.yml`).
