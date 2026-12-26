Read `item.md`, `itemRef`, `claimToCheck`, `repoPath`, `trackerConfig`, `doneSoFar`.

Follow the reporter's steps in `repoPath`. The result is `confirmed` when the bug appears (name the code path that causes it), `failed` when the steps were followed and it did not appear, `insufficient-detail` when the report does not say enough to try. Change nothing in the issue tracker and leave the repository as you found it.

Return:

- `verificationResult`: `confirmed`, `failed` or `insufficient-detail`.
- `verificationReport`: what you ran and what happened.
- `codePath`: the code path behind a confirmed claim, else `""`.
- `missingDetail`: exactly what the item does not say, else `""`.
- `maintainerMessage`: with `actionFailed` only.
- `event`, one of:
  - `actionFailed`: the codebase cannot be read or the commands cannot be run at all, for a reason that has nothing to do with the report.
  - `bugChecked`: the attempt gave one of the three results.

When an outside action fails, stop there and undo nothing: report `actionFailed`, with `maintainerMessage` telling the maintainer what failed and what was already done (`doneSoFar`, plus what you did here).
