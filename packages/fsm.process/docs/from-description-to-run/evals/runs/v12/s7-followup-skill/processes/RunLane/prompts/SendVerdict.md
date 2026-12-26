Write `verdict.md`, the verdict the lane acts on, replacing an earlier pass's file.

Read with `read_data`: `judgedFindings`, `currentIssue`, `repository`, `pullRequest`, `headSha`, `gatePass`, `maxGatePasses`, `mergingDoc`, `issueTrackerDoc`.

The file holds:
- each finding with its id, judged severity and reason;
- for each fix: the exact record row (as `mergingDoc` defines it) and its `<!-- gate: ... -->` line;
- the gate record to post when there is nothing to fix, with its `<!-- gate: ... -->` line;
- the decision: **merge** (merge, after the fixes if there are any), **re-verify** (after a critical fix; at most `maxGatePasses` passes in all, the first review included), or **Waiting on human**, with the exact steps the human must take.

A problem outside the issue's scope found by the reviewer becomes a new issue in the project's own tracker, after a duplicate check; it is not one of the fixes.

Outputs:
- `verdictDecision` = `merge`, `reverify` or `waitingOnHuman`. A critical finding never goes with `merge`; `reverify` has at least one fix.
- `verdictFixes` = the ids of every finding judged to fix, `[]` when none
- `verdictFiled` = the issues you filed, `[]` when none
- `event` = `verdictSent`

## How the previous visit ended
If you were sent back, change only what the reason names.

Done when the verdict holds every judged finding, the rows for each fix and the decision.
