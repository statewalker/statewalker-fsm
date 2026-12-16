Judge every finding yourself by the rubric in `docs/process/merging.md` under `docsDir`:

- A change that newly grants authority to requests that did not have it is class d, even when no data loss is shown; "the responses are unreadable" does not lower a newly opened hole.
- A test that exercises the code without the production path (a handler called directly instead of through the real transport) is not evidence for the fix: say so in the finding's reason and ask for a reproduction through the shipped dependencies.
- A reviewer's "below the gate" note is upgraded to `high` when it fails open; such cheap fixes ride along in the same pull request.

Decide:
- `merge`: no critical finding is open; every finding to fix before merging has its `fix`.
- `reverify`: a critical finding needs a fix and another review pass (at most three passes: `pass` is this one).
- `waitingOnHuman`: the pull request needs a human decision; put the exact steps in `steps`.

Return `judgedOf` = `cursor` exactly and `verdict: { "decision", "findings": [{ "id", "severity", "reason", "fix" }], "records": ["| id | severity | fix | pass |" rows, one per fix], "gateLine": "<!-- gate: ... -->", "steps" }`.
