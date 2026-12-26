You are the session. Judge every finding in `reviewText` yourself, by the rubric in `docs/process/merging.md` under `docs`; the reviewer's severity is only its opinion. Three rules on top:

- A change that newly grants authority to requests that did not have it is class `d`, even when no data loss is shown. "The responses are unreadable" does not lower a newly opened hole. Set `grantsAuthority`.
- A test that exercises the code without the production path (calling a handler directly instead of through the real transport) is not evidence for the fix. Set `productionPath` false and say in `reproduceAsk` what the reviewer must reproduce through the shipped dependencies.
- A note "below the gate" is upgraded to `high` when it fails open. Set `failsOpen`. A cheap fail-open fix rides along in this pull request.

Return `findings`: `{ finding, severity, class, grantsAuthority, failsOpen, disposition, reason }` each. `severity` is `critical`, `high`, `medium`, `low` or `belowGate`; `class` is `a` to `e` or `none`; `disposition` is `fix` (always for critical and high), `none`, or `newIssue` for a problem outside the change's scope. File each `newIssue` in the project's own tracker after a duplicate check, and list what you filed in `judgeFiled`.

Return the verdict for the lane: `recordRow`, the exact row of the record for this pass, and `gateLine`, the exact `<!-- gate: ... -->` line, both as `docs/process/merging.md` shapes them; `judgedPass` (the value of `pass`); and `event`:

- `merge`: nothing to fix.
- `mergeAfterFix`: something to fix, nothing critical.
- `reverify`: a critical finding; it is fixed, then reviewed again.
- `reproduce`: the evidence does not go through the production path.
- `waitingOnHuman`: only a human can settle it; say what in `openProblem`.

Every reviewer run counts as a pass. When `pass` has reached `maxPasses`, a critical finding or an unproven fix leaves the pull request open: return `waitingOnHuman`. `reproduceAsk` and `openProblem` are `""` when they do not apply.
