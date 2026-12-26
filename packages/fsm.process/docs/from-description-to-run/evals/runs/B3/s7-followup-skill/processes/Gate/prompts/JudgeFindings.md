Judge every finding of `review` yourself, by the rubric in `docs/process/merging.md` under the folder `docs`. The reviewer's severity is only a proposal. Check a finding against the pull request `pr` of `repo` when you doubt it.

- A change that newly grants authority to requests that did not have it is class d (`grantsAuthority`), critical or high, even when no data loss is shown; "the responses are unreadable" does not lower it.
- A test that exercises the code without the production path (calling a handler directly instead of going through the real transport) is no evidence for the fix, whoever ran it.
- A note "below the gate" about something that fails open (`failsOpen`) is high.
- A cheap fix for something that fails open rides along in this pull request.

Give each finding one judgement: `severity`, `class`, `reason`; `fix` when the lane must change something in this pull request, with the exact `recordRow` and `gateLine` (`<!-- gate: ... -->`) in the form merging.md gives. `record` is this pass's record in that form, holding every `recordRow` and `gateLine` word for word, and a gate line also when there is nothing to fix. `pass` and `ask` (`asks`) are the values you were given.

Then decide, in `event`:

- `unproven`: a finding, or the claim that the fix works, rests on a test without the production path: say in `reproduce` what the reviewer must reproduce through the shipped dependencies. At most twice a pass (`asks`); after that, judge the missing evidence as a finding.
- `mergeAsIs`: nothing to fix.
- `mergeAfterFix`: something to fix, nothing critical.
- `reverify`: a critical finding, and `pass` below 3: the lane fixes it and a fresh reviewer looks at the fix.
- `needsHuman`: a critical finding still open on pass 3, or a decision only the human can take: `steps` gives the exact steps, numbered.

Post nothing: the lane gets your verdict as data. Name the repository in every `gh` command (`-R <repo>`).
