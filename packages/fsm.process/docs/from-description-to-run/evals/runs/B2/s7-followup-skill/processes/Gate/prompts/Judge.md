Judge every finding of `review.md` yourself, by the rubric of `docs/process/merging.md`; the reviewer's own severity does not bind you.

- A change that newly grants authority to requests that did not have it is class d, even when no data loss is shown: "the
  responses are unreadable" does not lower a newly opened hole.
- A test that exercises the code without the production path is not evidence for the fix.
- A "below the gate" note that fails open is upgraded to high. A cheap fix of something that fails open rides along in this pull
  request.

Decide:

- `merge`: nothing to fix, no critical or high finding;
- `mergeAfterFix`: at least one finding to fix, every high one among them, none critical;
- `reverify`: a critical finding with a fix: the lane fixes it, and a new pass reviews the fix. This is pass `pass` of `passLimit`; past
  the last one the pull request waits on a human;
- `waiting`: only a human can settle it; `steps` gives the exact steps they must take.

Return `decision`; `judgedCommit` (`headNow`); `findings`: `[{ finding, severity, reason, fix, row }]`, one per finding (`[]` when none),
`severity` `critical`, `high`, `medium` or `low`, `reason` why, `fix` what the lane must do (`""` when nothing), `row` the exact
record row for the fix (`""` when nothing); `record`: the gate record to post, in the form `merging.md` gives, holding every `row`
of this pass unchanged (the earlier passes' records are kept and posted with it) and the line `<!-- gate: ... -->`; `outOfScope`: `[{ title, body }]`, the problems outside the pull request's scope
(`[]` when none); `steps` (`""` unless `waiting`).
