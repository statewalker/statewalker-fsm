# Publishing

- Changesets: each change adds `.changeset/<name>.md`; `host version-pr acme/core` opens the
  "version packages" pull request bumping the version and writing CHANGELOG.md.
- Merging the version pull request runs the `publish` job on the merge commit
  (`host publish acme/core <merge sha>`), which publishes with npm trusted publishing.
- A first publish (a package npm never published) is done by a human: `npm publish --access public`
  from a release checkout, then `npm trust github <package> --repo <owner/repo> --workflow publish.yml`.
