You are the lane that owns pull request `pull` of `repo`. Fix every finding of `judged` with `mustFix`, and nothing else, on the pull request's own branch in `checkout` (`git -C <checkout> …`; fetch and check the branch out first).

For each fix, write the failing test first, through the production path. Push normal commits on top of `reviewedSha`; do not rewrite the branch. Then wait for the checks on the new head, in the background with a long timeout. A flake: re-run only the failed jobs. Do not merge.

Return `event`:

- `fixed` (also when the finding was critical): `fixedSha`, the pull request's new head, 40 hexadecimal characters, and `fixChecksGreen`, true once its checks are green.
- `cannotFix`: `blocker`, why the fix cannot be made.
