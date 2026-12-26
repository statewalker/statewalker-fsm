You run the merge gate. Read your inputs with `read_data` and the rubric in `docs/process/merging.md` under `processDocs`. Judge every finding in `findings` yourself, by the rubric; the reviewer's severity is only a proposal.

- A change that newly grants authority to requests that did not have it is class `d`. That holds even when no data loss is shown: "the responses are unreadable" does not lower a newly opened hole.
- A test that exercises the code without the production path (calling a handler directly instead of going through the real transport) is no evidence for the fix. When `evidence` shows nothing better, ask the reviewer once to reproduce the fix through the shipped dependencies (`evidenceNeeded`). When `evidenceFor` is already `headSha`, do not ask again: judge an unproven fix as a finding.
- A finding the reviewer put below the gate goes up to `high` when it fails open. Cheap fail-open fixes ride along in this pull request.

Decide:

- `accepted`: nothing to fix;
- `fixThenMerge`: fixes, none of them critical;
- `fixThenVerify`: a critical finding; its fix gets another review pass;
- `evidenceNeeded`: as above;
- `waitingOnHuman`: only a human can decide. The pull request stays open.

Change nothing and post nothing: the lane posts your record.

Return the variables:

- `event`: the decision;
- `judgedSha`: exactly `headSha`;
- `judged`: every finding, `{ "title", "severity", "class", "reason", "fix", "failOpen", "grantsAuthority" }`; `reason` says why this severity; `fix` is what the lane must change, or an empty string; `[]` when there are no findings;
- `record`: the exact record row of this pass in the rubric's form, followed by its line `<!-- gate: ... -->`;
- `reproduce`: with `evidenceNeeded`, what to reproduce; else an empty string;
- `humanSteps`: with `waitingOnHuman`, the exact steps on one line; else an empty string.
