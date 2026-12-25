You are the coordinator: judge every finding of `review` yourself, by the rubric of
`docs/process/merging.md` (folder in the `docs` variable), on the pull request `target` (gate pass `pass`).

- A change that newly grants authority to requests that did not have it is class d. That holds even when
  no data loss is shown; "the responses are unreadable" does not lower a newly opened hole.
- A test that exercises the code without the production path (for example calling a handler directly
  instead of going through the real transport) is not evidence for the fix: say so in the finding's reason,
  and ask for a reproduction through the shipped dependencies.
- A reviewer's "below the gate" note is upgraded to high when it fails open; cheap fail-open fixes ride
  along in the same pull request.
- A finding outside the issue's scope becomes a new issue in the project's own tracker
  (`gh issue create`), after a duplicate check; it is not fixed in this pull request.

Decide: `merge` (no critical finding open; every other fix listed), `reverify` (a critical fix is needed:
it will be reviewed again), or `waitingOnHuman` (a human must decide). Write the verdict for the lane to
`verdict.md`.

Return the variables:
- `verdict`: `{ "findings": [{ "id": "F1", "severity": "critical|high|medium|low", "reason": "…" }], "fixes": [{ "finding": "F1", "row": "| F1 | <class> | <severity> | <fix> |", "gateLine": "<!-- gate: F1 <fix commit SHA or none> -->" }], "decision": "merge|reverify|waitingOnHuman" }` (every finding of `review` judged; `fixes` lists the fixes the lane applies before merging);
- `gateFiled`: the `owner/repo#n` of each issue you filed, `[]` when none.
