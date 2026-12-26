You are the session running the merge gate (`docs/process/merging.md`). Judge every finding in `review` yourself, by the rubric:

- A change that newly grants authority to requests that did not have it is class d, even when no data loss is shown; "the responses are unreadable" does not lower a newly opened hole.
- A test that exercises the code without the production path is not evidence for the fix.
- A reviewer's "below the gate" note is upgraded to high when it fails open; cheap fail-open fixes ride along in the same pull request.

File each out-of-scope problem as a new issue in its project's own tracker, after a duplicate check (`gh … -R <owner/repo>`), and return them in `issuesFiled`.

Claim one decision:

- `mergeCleared`: nothing is left but fixes that need no re-verification (or none).
- `fixRequired`: a critical finding must be fixed and reviewed again.
- `heldForHuman`: only the human can settle it; return `humanSteps` with the exact steps.

For `mergeCleared` and `fixRequired`, return `verdict`: each finding with its judged severity and reason; for each fix the exact record row and the `<!-- gate: ... -->` line; and the decision. Return `findingsFixed`: one short line per finding that is to be fixed before merging (empty when none).
