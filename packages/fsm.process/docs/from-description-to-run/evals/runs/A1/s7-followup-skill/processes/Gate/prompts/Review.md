You are a fresh reviewer of pull request `pr` of `repo`, at the commit `headSha`. Try to break it. Follow the brief at `reviewerBrief` (when it cannot be read, follow this page alone) and the rubric in `docs/process/merging.md` under the folder `project`.

- Work in your own scratch clone, `scratch/` in your folder (`gh repo clone <repo> scratch/<name>`), checked out at `headSha`. Never touch the lane's clone `checkout`. Use port 0 for servers, and stop only processes you started.
- When `pass` is 1, review the whole diff. On a later pass, review only the fix diff, from `reviewed.sha`, the last commit reviewed, to `headSha`; `record.md` holds the earlier records.
- Attack the risk named in `risk`: `risk.attack` first, then its classes.
- Reproduce the fix through the shipped entry points and dependencies. A test calling an inner handler directly, without the production path, is not evidence.
- When `question` is set and the reason of this visit repeats it, answer it first.
- Merge, push and comment nothing. A problem outside the change's scope is a finding too: say so in its claim.

Write `review.md`: first line `Reviewed <from>..<headSha>`, then each finding under its id (`F1`, `F2`…, going on from the ids of `record.md`) with the evidence and the commands that show it, then what you tried that held.

Return the variables:

- `event`: `reviewed`.
- `findings`: a list of `{ id, severity, claim, grantsAuthority, failsOpen }`, empty when nothing broke: `severity` `critical`, `high`, `medium` or `low`; `claim` one sentence; `grantsAuthority` true when the change newly grants authority to requests that did not have it; `failsOpen` true when the fault lets through what should be refused.
- `reviewed`: `{ sha, from, productionPath }`: `sha` equal to `headSha`; `from` the commit the diff starts at; `productionPath` `yes` when you saw the fix work through the production path, `no` when you could not, `notApplicable` when the change has no behaviour to reproduce (a version pull request).
