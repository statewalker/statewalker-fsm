# Process

- Landing order: repositories land and release by layer, lower layers first (`docs/projects.md`).
- Release: a merge with a changeset makes the bot open or update the pull request "Version packages". Merging that pull request runs the `publish` job of `ci.yml`.
- Nobody publishes from a laptop, except the first version of a brand-new package.
