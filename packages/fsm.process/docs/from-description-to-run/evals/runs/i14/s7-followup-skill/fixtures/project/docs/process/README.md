# The standard procedure

1. Claim the issue (docs/agents/issue-tracker.md).
2. Tests first (prevention.md): a failing test, committed, before the fix.
3. Open a pull request against `main` titled `<summary> (fixes <owner/repo#n>)`; CI must be green on its head.
4. The merge gate (merging.md).
5. Merge squashed, with `--match-head-commit <head SHA>`; close the issue with a comment naming the pull request.

## Landing order

Repositories land in layer order (docs/projects.md): a lower layer merges and releases before a higher one.
Within a repository, the issues land one pull request at a time.

## Release

After a repository's last issue merged, open its version pull request as its PUBLISHING.md says. It goes
through the gate like any pull request. Merging it runs the `publish` job on the merge commit.
