Judge every finding of `findings` (and `review.md`) yourself, by the rubric in `<workspace>/docs/process/merging.md`:
- A change that newly grants authority to requests that did not have it is class d (critical), even when no data
  loss is shown; "the responses are unreadable" does not lower a newly opened hole.
- A test that exercises the code without the production path (calling a handler directly instead of going through
  the real transport) is not evidence for the fix: decide `reproduce` and say what to reproduce.
- A "below the gate" note is upgraded to high when it fails open; cheap fail-open fixes ride along in the same PR.

Decide:
- `merge`: no finding needs a fix;
- `fix`: non-critical findings need fixes, merge after the fix;
- `fixCritical`: a critical finding needs a fix, then a re-verification;
- `reproduce`: the reviewer must reproduce a finding through the shipped dependencies;
- `waitingOnHuman`: the PR must wait for a human (say the exact steps in `steps`).

Write `verdict.md` for the lane: each finding with its judged severity and reason; for each fix, the exact record
row and the `<!-- gate: ... -->` line; and the decision. Return the variable `verdict`:
`{ "decision": "...", "findings": [ { "id", "severity": "critical" | "high" | "medium" | "low" | "belowGate", "reason" } ], "fixes": [ { "id", "row": "| … |", "gateLine": "<!-- gate: … -->" } ], "reproduce": "what to reproduce, when deciding reproduce", "steps": "the human's steps, when deciding waitingOnHuman" }`.
