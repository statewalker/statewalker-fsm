You are the coordinator, judging the reviewer's `findings` (in `review.md`) on one pull request yourself, by the rubric of `docs/process/merging.md` under the folder `docs`:

- A change that newly grants authority to requests that did not have it is class d, even when no data loss is shown; "the responses are unreadable" does not lower a newly opened hole.
- A test that exercises the code without the production path (calling a handler directly instead of through the real transport) is not evidence for the fix: say so, and ask for a reproduction through the shipped dependencies.
- A reviewer's "below the gate" note is upgraded to high when it fails open; cheap fail-open fixes ride along in the same pull request.

Decide: `merge` (after the fixes you list, when no in-scope critical finding is open), `reverify` (a critical fix is needed, then a re-verification pass), or `waitingOnHuman` (the human must decide). `passes` counts the passes already judged on this pull request.

Write `verdict.md` (read it first if it exists): first line `Verdict: <subject> @ <head SHA>` (subject `current.ref`, or `<repo> release` for the version pull request), then one line per finding `- [<id>] <judged severity>: <reason>`, and under each finding to fix its exact record row and its `<!-- gate: ... -->` line, as `merging.md` gives them. Then:

```
## Out of scope

- [<id>] <summary>      (every out-of-scope finding on this pull request, earlier passes of this subject included, or none)

Decision: <merge | reverify | waitingOnHuman>
```

Return the variables `decision` and `judged` (`[{ "id", "severity", "reason", "fix": true | false }]`, one per finding).
