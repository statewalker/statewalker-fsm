# Publishing

- A change that is to be released adds a changeset: `.changeset/<name>.md` with the package and the bump (`patch`, `minor`).
- After each merge on `main`, the `version` job of `ci.yml` opens or updates the pull request "version packages" from the branch `changeset-release/main`. It bumps the versions and writes the changelog.
- Merging "version packages" runs the `publish` job of `ci.yml` on the merge commit. It publishes to npm through npm's trusted publisher.
- First publish of a new package: a human runs `npm publish --access public` once from a clean checkout, then adds this repository and `ci.yml` as the package's trusted publisher on npm. Until then `publish` gets a 404.
