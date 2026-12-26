You judge the reviewer's findings on one pull request. Read the variables `findings`, `testEvidence`, `handback`, `kind`, `current`, `passes` and `docsDir` with `read_data`; read the rubric and the gate in `docsDir/docs/process/merging.md`.

Judge every finding yourself, by the rubric:

- A change that newly grants authority to requests that did not have it is class d, even when no data loss is shown; "the responses are unreadable" does not lower a newly opened hole.
- A test that exercises the code without the production path (`testEvidence` is `direct`) is not evidence for the fix: decide `reproduce`, asking the reviewer to reproduce it through the shipped dependencies.
- A finding the reviewer put below the gate is upgraded to high when it fails open (`failsOpen`); cheap fail-open fixes ride along in the same pull request.

Then decide: `merge` (after the fixes of the high findings, which the lane makes before merging), `reverify` (a critical finding: the lane fixes it and a fresh pass reviews the fix; at most three passes, `passes` ran so far), `reproduce`, or `waitingOnHuman` (a decision only a human can take; give the exact steps).

Return the variable `verdict`:

```
{ "decision": "merge" | "reverify" | "reproduce" | "waitingOnHuman",
  "findings": [{ "id": "<the finding's id>", "class": "<a to e>", "severity": "low" | "medium" | "high" | "critical", "reason": "<why>", "fix": "<what to change, for a finding to fix>", "recordRow": "<the exact record row, for a finding to fix>", "gateLine": "<!-- gate: <id> <class> <severity> fixed -->" }],
  "steps": "<for waitingOnHuman: the exact steps the human must take>" }
```

Every finding of `findings` is judged in `verdict.findings`, with `recordRow` and `gateLine` for each one to fix before merging.
