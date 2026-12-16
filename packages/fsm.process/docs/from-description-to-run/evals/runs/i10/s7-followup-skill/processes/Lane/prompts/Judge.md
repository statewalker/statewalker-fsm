Judge every finding in `review` yourself, by the rubric in `docs/process/merging.md`:

- A change that newly grants authority to requests that did not have it is class d, critical, even when no data loss is shown; "the responses are unreadable" does not lower a newly opened hole.
- A test that exercises the code without the production path is not evidence for the fix: the fix must be reproduced through the shipped dependencies.
- A reviewer's "below the gate" note is upgraded to high when it fails open; cheap fail-open fixes ride along in the same pull request.

Decide: `merge` (nothing to fix), `fix` (fix the high and critical findings, then merge, or re-verify after a critical fix; this is pass `pass` of at most three), or `hold` (Waiting on human: the human must decide or act).

Return the variable `verdict`: `{ "decision": "merge" | "fix" | "hold", "critical": true | false (a critical finding is fixed in this round), "sha": "<hb.headSha, bare>", "findings": [{ "title": "...", "severity": "...", "reason": "...", "row": "the exact record row", "gateLine": "<!-- gate: ... -->" }], "humanSteps": "Waiting on human: the exact steps (only for hold)" }`.
