# Publishing

- A change to the package's behaviour carries a changeset: a file `.changeset/<name>.md` holding

  ```
  ---
  "@acme/queue": patch
  ---

  What changed, in one sentence.
  ```

  `patch`, `minor` or `major`. No tool is needed to write it.
- After each merge to `main`, a bot opens or updates the version pull request, "Version Packages", on the branch `changeset-release/main`: it bumps the version, writes the changelog and removes the changesets. Nobody edits it by hand.
- Merging the version pull request runs the `publish` job of `ci.yml` on the merge commit, which publishes to npm with a trusted publisher.
- First publish of a new package: a maintainer runs `npm publish --access public` in the package, then adds its trusted publisher with `npm trust github <package> --repo acme/queue --file ci.yml`.
