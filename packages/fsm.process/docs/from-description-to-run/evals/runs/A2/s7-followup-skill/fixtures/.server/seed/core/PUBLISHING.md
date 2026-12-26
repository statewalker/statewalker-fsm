# Publishing @acme/core

- A change that users see adds a changeset, `.changeset/<name>.md`:

  ```
  ---
  "@acme/core": patch
  ---

  What changed, in one sentence.
  ```

- When a changeset lands on `main`, the release workflow opens or updates the pull request `version packages` from the branch `changeset-release/main`.
- Merging that pull request runs the `publish` job of `ci.yml` on the merge commit. It publishes with npm trusted publishing: no token.
- A 404 in that job for a package that exists means npm has no trusted publisher for this repository: `npm trust github @acme/core --repo acme/core --file ci.yml`, then re-run the failed publish job.
- First publish of a new package: a maintainer runs `npm publish --access public` from a clean checkout of `main`, then adds the trusted publisher with the command above.
