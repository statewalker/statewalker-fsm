# Publishing @acme/core

Releases use changesets. Each pull request that changes the package adds a file `.changeset/<name>.md`:

    ---
    "@acme/core": patch
    ---
    One line saying what changed.

## The version pull request

After the last merge of a release, the lane opens the version pull request itself: on the branch `release/version-packages` from `main`, bump `version` in `package.json` by the highest bump of the changesets in `.changeset/` (patch, minor, major), add the lines to `CHANGELOG.md`, delete those changeset files, commit "version packages", push, and open a pull request titled `version packages`.

## The publish job

Merging the version pull request runs the `publish` workflow on the merge commit (`gh run list --workflow publish --commit <sha>`). It publishes to npm with npm trusted publishing (no token).

## A first publish

A package npm does not know yet must be published once by hand by a maintainer (`npm publish --access public`), who then adds its trusted publisher: `npm trust github <package> --repo <owner/repo> --file publish.yml`.
