Read the rubric in `docs/process/merging.md` (`docs` folder). Judge every finding of `review.md` yourself:

- A change that newly grants authority to requests that did not have it is class d, even when no data loss is shown; "the responses are unreadable" does not lower a newly opened hole.
- A test that exercises the code without the production path is not evidence for the fix: ask for a reproduction through the shipped dependencies.
- A "below the gate" note is upgraded to high when it fails open; cheap fail-open fixes ride along in the same pull request.

Decide one of: `merge` (after the fixes you list, none critical), `reverify` (a critical finding needs a fix and another pass), `waitOnHuman` (only a human can decide; give the exact steps).

Write `verdict.md`: each finding with its judged severity and reason; for each fix, the exact record row and its gate line; the decision. Return `verdict` as:

```
{ "decision": "merge" | "reverify" | "waitOnHuman",
  "findings": [{ "title": "...", "severity": "critical|high|medium|low", "reason": "..." }],
  "fixes": [{ "row": "| <finding> | <severity> | <fix> |", "gateLine": "<!-- gate: pass=<pass> head=<headSha> severity=<severity> -->" }],
  "steps": "<for waitOnHuman: the exact steps the human must take>" }
```

and `judgedHead`: the `headSha` of `handback`.
