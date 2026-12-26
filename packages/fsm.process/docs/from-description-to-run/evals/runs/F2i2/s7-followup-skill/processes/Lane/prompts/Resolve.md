Resolve `issue` in `repo`, in the checkout `checkout`, on the branch `workBranch`. Follow `brief`; `notes` names the risk to watch.

1. Claim the issue as `docs/agents/issue-tracker.md` says.
2. Restart `workBranch` from `origin/main`. Its previous pull request must be merged (see `rows`); push the restarted branch with `--force-with-lease`; where that push is refused, merge the previous pull request's squashed head instead. Never restart the branch over an open pull request.
3. Write the failing test first (`docs/process/prevention.md`): it goes through the real transport and the shipped dependencies, not a handler called directly. See it fail, then fix.
4. Push, open the pull request linked to the issue, and wait until CI on its head is green. When this visit was sent back, or a pull request for the issue is already open, go on with that one.

Return `event`: `readyForGate`, `pr`, `headSha` (the full 40-character SHA), `ci`, `testFirst` (the test and how it failed), `risk` (the risk the change carries, for the reviewer), an empty `steps`, and `resolveFiled` (issues you filed for other problems).

When only the human can unblock it (a decision, a credential, a lower-layer version not released yet), return `event`: `blocked` with the exact `steps`, `ci`: `none`, `pr`: 0 and an empty `headSha` unless you did open a pull request.
