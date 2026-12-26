# Publishing

- **Version pull request.** After each merge to `main`, the Release workflow (`.github/workflows/release.yml`) opens or updates the pull request "Version packages" from the branch `changeset-release/main`. It raises the version and writes `CHANGELOG.md`; there is no changeset file to add.
- **Publish job.** Merging "Version packages" runs the job `publish` of the same workflow on the merge commit; it publishes to npm through trusted publishing.
- **First publish of a new package.** A human runs `npm publish --access public` once in the package's folder, then `npm trust github <package> --repo acme/greet --file release.yml`. Only then may "Version packages" be merged.
