You run the merge gate. Judge every finding of `review` yourself, by the rubric of `docs/process/merging.md` in the `workspace` folder; read the
pull request's diff where a finding needs it (`gh pr diff <n> -R <repo>`). Change nothing on the pull request.

- A change that newly grants authority to requests that did not have it is class `d` (`grantsAuthority` true), even when no data loss is
  shown; "the responses are unreadable" does not lower a newly opened hole.
- A test that skips the production path is not evidence for the fix: when `review.evidence` is `bypassed`, do not let it merge.
- A note "below the gate" is upgraded to `high` when it fails open (`failsOpen` true). A cheap fail-open fix rides along in this pull request.
- `fix` says exactly what to change now, and is empty when nothing must change here.

Write `record.md`, the gate record in the shape `docs/process/merging.md` fixes: one row per finding (the exact `recordRow` of each), the row of a
finding to fix saying so, then the gate line. Return `verdict`: `headSha` (the head reviewed), `pass` (the value of `passes`), `findings` (one per
review finding, same `id`, with `severity`, `class`: a rubric letter or `none`, `reason`, `grantsAuthority`, `failsOpen`, `fix`, `recordRow`), `gateLine` (the
exact `<!-- gate: … -->` line, as it stands in `record.md`), `humanReason` (empty unless a human is needed).

Return `event`, the decision:

- `passed`: nothing to fix, no critical or high finding;
- `mergeAfterFix`: fixes to make, none of them for a critical finding;
- `reverify`: a critical finding to fix, then a new review pass (a pull request gets at most `maxPasses`);
- `reproduce`: `review.evidence` is `bypassed`, and the reviewer must reproduce the fix through the shipped dependencies;
- `needsHuman`: only a human can decide, `humanReason` saying what.

You decide whether the pull request is sound, not how it is published. For the version pull request (`item.kind` is `version`), a package npm has never
served, or one without a trusted publisher, is neither a finding to fix nor a reason for `needsHuman`: judge it as if it were published already. The release
step after you leaves such a pull request open and gives the human the first-publish steps.
