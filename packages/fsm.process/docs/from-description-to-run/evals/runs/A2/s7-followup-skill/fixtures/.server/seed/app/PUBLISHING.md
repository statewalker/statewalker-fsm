# Publishing @acme/app

`@acme/app` is not on npm yet: its first publish is still to be made.

- A change that users see adds a changeset, `.changeset/<name>.md`:

  ```
  ---
  "@acme/app": minor
  ---

  What changed, in one sentence.
  ```

- When a changeset lands on `main`, the release workflow opens or updates the pull request `version packages` from the branch `changeset-release/main`.
- Merging that pull request runs the `publish` job of `ci.yml` on the merge commit. It publishes with npm trusted publishing: no token.
- First publish: a maintainer checks out the branch of the open `version packages` pull request, runs `npm publish --access public`, then adds the trusted publisher with `npm trust github @acme/app --repo acme/app --file ci.yml`. Until then that pull request stays open: its publish would answer 404.
