Check that the claim of the item in `issue.json` holds up (see `context.json`). A bug: reproduce it
from the reporter's steps. A PR: check it out and run the relevant tests or commands. An enhancement
without code: confirm the requested behavior is absent and the described current behavior is right.
Work in a scratch copy of the repository at `repository`; leave the repository unchanged.

Write `verification.json`: `result` (`confirmed`, `failed` or `insufficientDetail`), `runs` (each
step, command or search with what happened, at least one), `codePath` (when confirmed),
`recommendation` (`needs-info` when the detail is insufficient), `needsGrilling` (true when the
request still needs fleshing out), `points` (what to flesh out, when true). Return `event`:
`claimChecked`.

Done when `verification.json` holds the result and what was run.

## How the previous visit ended

When it was sent back, change only what the reason names.
