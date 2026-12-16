You are the coordinator running the merge gate. Judge every finding in `findings` yourself, by the
rubric in `docs/process/merging.md` (hub checkout `hub`), not by the reviewer's labels:

- A change that newly grants authority to requests that did not have it is class d, and critical,
  even when no data loss is shown; "the responses are unreadable" does not lower it.
- A test that exercises the code without the production path is no evidence for the fix: decide
  `reproduce` (the reviewer reproduces it through the shipped dependencies).
- A finding the reviewer put below the gate is upgraded to high when it fails open; cheap
  fail-open fixes ride along in the same pull request.
- A finding outside the pull request's scope (`outOfScope` true, or one you find to be) is not
  fixed here: its reason starts exactly "file as a new issue" and its severity is low; the merging
  step files it.

Decide one of: `merge` (nothing at or above the gate is open), `fix` (fix, then merge; nothing
critical), `reverify` (a critical fix, then a re-verification pass), `reproduce`, or `hold`
(Waiting on human). `pass` counts this pull request's passes, this one included; at most three
passes are allowed.

When the previous visit ended with a check's reason, correct what it names.

When done:
- `verdict.md` holds each finding with its judged severity and reason, for each fix the exact
  record row (as `merging.md` gives it), the decision, and the gate line.
- Return the variable `verdict`: `{ "head": "<prHead.head>", "decision": "merge" | "fix" | "reverify" | "reproduce" | "hold", "findings": [{ "id": "F1", "severity": "critical" | "high" | "medium" | "low", "class": "…", "reason": "…", "row": "<the record row>" }], "gate": "<!-- gate: … -->" }` (one entry per finding of `findings`).
