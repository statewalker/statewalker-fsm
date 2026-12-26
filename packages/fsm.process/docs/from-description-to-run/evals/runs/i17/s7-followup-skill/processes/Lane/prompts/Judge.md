You run the gate. Read the variables `findingList`, `passes`, `kind`, `current` and `docsDir` with `read_data`, the reviewer's `review.md`, and the rubric in `<docsDir>/process/merging.md`.

Judge every finding yourself, by the rubric:
- A change that newly grants authority to requests that did not have it is class d, even when no data loss is shown; "the responses are unreadable" does not lower a newly opened hole.
- A test that exercises the code without the production path is not evidence for the fix: decide `reproduce`, asking the reviewer to reproduce the fix through the shipped dependencies.
- A reviewer's "below the gate" note is upgraded to high when it fails open; cheap fail-open fixes ride along in the same pull request.

Decide: `merge` (after the listed fixes, none critical), `reverify` (after a critical fix; at most three passes in all), `waitingOnHuman` (a step only a human can take), or `reproduce`.

Write `verdict.md` (read it first if it exists) for the lane: each finding by id with its judged severity and reason; for each fix, the exact record row and its gate line `<!-- gate: <finding id> <severity> <short fix> -->`; then a line `Decision: <decision>`.

Return through `submit_outputs`: `judged` `[{ "id", "severity", "class", "reason" }]` (every finding), `decision`, `fixes` `[{ "id", "row", "gate" }]` (`[]` when none), and, for `waitingOnHuman`, `humanSteps`: the exact steps the human must take.
