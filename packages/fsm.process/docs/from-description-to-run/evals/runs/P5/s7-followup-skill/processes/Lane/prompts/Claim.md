Read "Claims" in docs/agents/issue-tracker.md of the processRepo folder. Look at the issue and claim it in that form; return the address of the claim. When someone else holds a live claim on it, do not claim it: return in waitingStep, on one line, what the human must settle and with whom.

## What to read

- `processRepo` (a start parameter, through `read_data`): The checkout of the root project, holding docs/projects.md, docs/process/ and docs/agents/.
- the variable `ticket` (through `read_data`): The issue being worked, owner/repo#n.
- the file `lane-brief.md` (`Read` it): The brief the lane works from.

## What to produce

- Return the variable `claimUrl` through `submit_outputs`: The address of the claim. Plain text.
- Return the variable `waitingStep` through `submit_outputs`: What the human must do for the issue, one step per line. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `claimed`: The lane claimed the issue. It needs `claimUrl`.
  - `claimHeld`: The lane found a live claim of someone else. It needs `waitingStep`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The issue trackers, pull requests and CI of the repositories, reached with gh. is reached with the `gh` command (Bash).
