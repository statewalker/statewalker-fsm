The workspace (`workspace` variable, an absolute path) holds the outside systems: `docs/` (process documents, and `docs/skills/followup/LANE-BRIEF.md`, `REVIEWER-BRIEF.md`), `tracker/<owner>/<repo>/issues/<n>.json` and `tracker/<owner>/<repo>/pulls/<n>.json` (the tracker: post a comment by appending `{ "author", "body" }` to `comments`), `repos/<name>.git` (origins) and `bin/` (the tools the repository's `PUBLISHING.md` names: `bin/ci`, `bin/publish`, `bin/npm-view`, `bin/version-pr`). `checkout` is your clone of `repo`.

Judge every finding of `review.md` yourself, by the rubric of `docs/process/merging.md`:

- A change that newly grants authority to requests that did not have it is class d, even when no data loss is shown.
- A test that exercises the code without the production path is not evidence for the fix: ask for a reproduction through the shipped dependencies.
- A reviewer's "below the gate" note is upgraded to high when it fails open; cheap fail-open fixes ride along in the same pull request.

Problems outside the issue's scope become new issues in the project's own tracker, after a duplicate check; list them in `filed` (`"owner/name#n title"`).

Write `verdict.md`: each finding with its judged severity and reason; for each fix, the exact record row and its gate line; then the decision:

```
- <severity>: <finding>: <reason>
  Record: | <ref> | <finding> | <severity> | fixed before merge |
  <!-- gate: <ref> <severity> <finding> -->
Decision: merge | reverify | waitingOnHuman
```

The decision is `merge` (after its listed fixes), `reverify` (a critical finding the lane must fix; at most three passes, `pass` is this one), or `waitingOnHuman` (a step only a human can take). Return `decision`, `findings` (`[{ "severity", "summary", "fix": true | false, "reason" }]`) and `filed`.
