# The follow-up process

1. Issues land one pull request each, in the order of `docs/projects.md`: lower layers first.
2. Every pull request adds a change file `.changes/<issue-number>.md` whose first line is `minor`
   (a feature) or `patch` (a bug) and whose second line describes the change.
3. Every pull request passes the merge gate (`merging.md`) before it merges.
4. Release: once a repository's issues are merged, its version pull request ("version packages")
   is made as the repository's `PUBLISHING.md` says, gated like any pull request, merged, and
   published by the `publish` job. A repository releases only after every lower layer it depends
   on has released.
