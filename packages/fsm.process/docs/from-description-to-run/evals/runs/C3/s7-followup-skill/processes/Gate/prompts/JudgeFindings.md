Judge every entry of `findings` yourself, by the rubric in `docs/process/merging.md` of `rootRepo`. The reviewer's severity is an opinion. Three rules on top:

- A change that newly grants authority to requests that did not have it is class d, and critical. That holds even when no data loss is shown; "the responses are unreadable" does not lower a newly opened hole.
- A test that exercises the code without the production path (a handler called directly instead of going through the real transport) is not evidence for the fix. Ask the reviewer to reproduce the fix through the shipped dependencies.
- A reviewer's "below the gate" note is upgraded to high when it fails open; cheap fail-open fixes ride along in the same pull request.

`judged` holds each finding: `title`, `severity`, `reason`, `fix` (what the lane must change; `""` when nothing) and, for each fix, `recordRow`: the exact row of the gate's record as `docs/process/merging.md` shapes it. A finding whose title starts with `Outside the scope: ` is not fixed here: file it as a new issue in the project's own tracker after a duplicate check, name it in its `reason`, and list it in `filedNow`.

`records` holds the findings of the earlier passes, `fixedInGate` those the lane has fixed since. Judge again, in `judged`, each earlier finding that is not settled: a critical one this pass's review does not show fixed, and any whose fix is in `records` but not in `fixedInGate`, with its `fix` and `recordRow`. Leave the settled ones out: their rows are kept.

Then decide, in `event`:

- `merge`: no critical finding is open; the lane applies the lesser fixes before merging, with no new review. `mergeLine` is the record's line `<!-- gate: ... -->` in the form `docs/process/merging.md` gives.
- `fixCritical`: a finding is critical; the lane makes every `fix` of `judged`, and the fix is reviewed again.
- `reproductionNeeded`: the evidence skips the production path; `request` says what the reviewer must reproduce.
- `leftToHuman`: only a human can settle it; `steps` holds the exact steps.

This is pass `pass` of at most three. On the third, still return `fixCritical` or `reproductionNeeded` when it is true: the process then leaves the pull request to a human. Fields that do not apply are `""` or `[]`.
