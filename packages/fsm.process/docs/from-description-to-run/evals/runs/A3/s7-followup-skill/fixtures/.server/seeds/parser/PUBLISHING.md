# Publishing @acme/parser

1. A fix adds a changeset, `.changeset/<name>.md`:

   ```md
   ---
   "@acme/parser": patch
   ---

   One line for the changelog.
   ```

2. After the merge, the `release` workflow opens or updates the version pull request, "Version packages", on the branch `changeset-release/main`.
3. Merging that pull request starts the `publish` job on the merge commit, which publishes with npm trusted publishing (no token).
4. A first publish: a human runs `npm publish --access public` from a checkout, then adds the trusted publisher with `npm trust github @acme/<package> --repo acme/parser --file release.yml`, then re-runs the failed publish job.
