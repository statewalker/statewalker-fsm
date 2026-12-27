Read docs/process/prevention.md in the processRepo folder and the issue with its comments, and mind the issue's note and the deferred bugs. On the session branch in the checkout, write the test that shows the issue, through the production path and not by calling a handler directly. Run it, see it fail for the issue's reason, and commit it. Use port 0 and stop only processes you started, never by name. When the issue needs a change of a lower layer that is not released yet, or cannot be worked, return in waitingStep the exact steps the human must take, one per line.

## What to read

- `checkout` (a start parameter, through `read_data`): The path of the repository's checkout.
- `branch` (a start parameter, through `read_data`): The session branch: the one branch name every lane uses in its repository.
- `deferredBugs` (a start parameter, through `read_data`): The repository's deferred bugs.
- `processRepo` (a start parameter, through `read_data`): The checkout of the root project, holding docs/projects.md, docs/process/ and docs/agents/.
- the variable `issue` (through `read_data`): The issue being worked.
- the variable `ticket` (through `read_data`): The issue being worked, owner/repo#n.
- the file `lane-brief.md` (`Read` it): The brief the lane works from.

## What to produce

- Return the variable `testEvidence` through `submit_outputs`: The failing test: its name, commit and failure output. Plain text.
- Return the variable `waitingStep` through `submit_outputs`: What the human must do for the issue, one step per line. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `testFails`: The lane's test fails for the issue's reason. It needs `testEvidence`.
  - `testNeedsRelease`: The lane found that the issue needs a lower layer's unreleased change. It needs `waitingStep`.
  - `testStuck`: The lane could not write a failing test for the issue. It needs `waitingStep`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The issue trackers, pull requests and CI of the repositories, reached with gh. is reached with the `gh` command (Bash).
