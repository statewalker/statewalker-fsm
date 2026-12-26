Read `item.md`, `itemRef`, `claimToCheck`, `repoPath`, `trackerConfig`, `doneSoFar`.

In `repoPath`, note the current checkout, check out the PR and run the tests or commands relevant to its claim. The result is `confirmed` when the diff does what it claims (name the code path), `failed` when it does not (a test that runs and fails is a result), `insufficient-detail` when the PR does not say enough to tell what to check. Then go back to the checkout that was there before. Change nothing in the issue tracker.

Return:

- `verificationResult`: `confirmed`, `failed` or `insufficient-detail`.
- `verificationReport`: what you ran and what happened.
- `codePath`: the code path behind a confirmed claim, else `""`.
- `missingDetail`: exactly what the item does not say, else `""`.
- `maintainerMessage`: with `actionFailed` only.
- `event`, one of:
  - `actionFailed`: the PR cannot be checked out, the commands cannot be run at all, or the earlier checkout cannot be restored.
  - `pullRequestChecked`: the check gave one of the three results.

When an outside action fails, stop there and undo nothing: report `actionFailed`, with `maintainerMessage` telling the maintainer what failed and what was already done (`doneSoFar`, plus what you did here).
