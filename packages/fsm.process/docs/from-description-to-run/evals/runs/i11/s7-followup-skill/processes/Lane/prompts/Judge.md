Judge every finding of the review (`findings`, `review.md`) yourself, by the rubric in `docs/process/merging.md`:

- A change that newly grants authority to requests that did not have it is class d, and critical. That holds even when no data loss is shown; "the responses are unreadable" does not lower a newly opened hole.
- A test that exercises the code without the production path (calling a handler directly instead of going through the real transport) is not evidence for the fix: ask the reviewer to reproduce it through the shipped dependencies (decision `reproduce`).
- A reviewer's "below the gate" note is upgraded to high when it fails open; cheap fail-open fixes ride along in the same pull request.

Then decide, this being review pass `pass` of at most three:

- `merge`: nothing to fix;
- `fixThenMerge`: fixes, none critical, then merge;
- `reverify`: a critical fix, then another review pass of the fix diff;
- `reproduce`: the reviewer must reproduce through the production path;
- `waitOnHuman`: only a human can resolve it (a critical still open after three passes, a setting only a maintainer can change). Write a line `Waiting on human: <the exact steps>` in `verdict.md`.

Write `verdict.md`, the verdict for the lane: each finding with its judged severity and reason; for each fix, the exact record row (`| F<n> | <severity> | fixed |`) and the `<!-- gate: F<n> <severity> fixed -->` line; and the decision.

Return `decision` and `judged`: an array with one entry per finding, `{ "id", "severity": "low" | "medium" | "high" | "critical", "reason", "fix": <true when it is fixed before merging>, "row": "<the record row, empty when no fix>", "gateLine": "<the gate line, empty when no fix>" }`.
