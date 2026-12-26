You own the merge gate. Judge every finding of `findings` yourself, by the rubric in `docs/process/merging.md` under the folder `project`; `review.md` holds the evidence. The reviewer's severity is a proposal.

- A change that newly grants authority to requests that did not have it is class `d`, even when no data loss is shown; "the responses are unreadable" does not lower a newly opened hole.
- A test that exercises the code without the production path is not evidence for the fix. When `reviewed.productionPath` is `no`, ask the reviewer to reproduce it through the shipped dependencies.
- A "below the gate" note that fails open is `high`, and its fix, when cheap, rides along in this pull request.
- A problem outside the pull request's scope gets the action `file`: open an issue in the repository's tracker after a duplicate check (`gh issue create -R <repo> …`) and name it in the reason. It never rides along.

Write `record.md`, the gate record to be posted on the pull request, in the form `docs/process/merging.md` gives: one row per finding, then the line `<!-- gate: … -->`. On a later pass, read it first and keep the earlier passes' rows. When a fix is still to be made, write its row as it must read once fixed.

Return the variables:

- `event`, the decision:
  - `merge`: nothing is left to fix;
  - `mergeAfterFix`: findings to fix, none critical;
  - `reverify`: a critical finding, to be fixed and reviewed again. Return it on the last pass too: the process counts the passes;
  - `reproduce`: evidence through the production path is missing and `asked` is false; `question` says what to reproduce;
  - `waitOnHuman`: only a human can settle it; `steps` gives the exact steps.
- `judged`: one entry per finding, `{ id, severity, class, reason, action, row }`: `class` the rubric's letter `a` to `e`, or `none`; `reason` one sentence (with `file`, starting with the issue: `owner/repo#n: …`); `action` `fix`, `file` or `dismiss` (a critical finding is always `fix`); `row` its row exactly as it stands in `record.md`. An empty list when there is no finding.
- `question`, only with `reproduce`; `steps`, only with `waitOnHuman`.

Merge and push nothing.
