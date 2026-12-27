On the session branch in the checkout, make the failing test pass with the smallest change that resolves the issue. When ciFailure is not empty, repair what it names. Run the repository's tests and commit. Write pr.md: a title line, then what changed, the test that failed before, and the issue it resolves. A problem outside the issue's scope never rides along: after a duplicate check, file it as a new issue in this repository's tracker and return each filed issue in filedNow, one per line. Use port 0 and stop only processes you started, never by name. When the issue needs a change of a lower layer that is not released yet, or cannot be fixed, return in waitingStep the exact steps the human must take, one per line.

## What to read

- `checkout` (a start parameter, through `read_data`): The path of the repository's checkout.
- `branch` (a start parameter, through `read_data`): The session branch: the one branch name every lane uses in its repository.
- `deferredBugs` (a start parameter, through `read_data`): The repository's deferred bugs.
- the variable `issue` (through `read_data`): The issue being worked.
- the variable `ticket` (through `read_data`): The issue being worked, owner/repo#n.
- the variable `testEvidence` (through `read_data`): The failing test: its name, commit and failure output.
- the variable `ciFailure` (through `read_data`): The failed job and its error; blank before CI failed.
- the file `pr.md` (`Read` it): The pull request's title line and text. It may be absent: then go on without it.
- the file `lane-brief.md` (`Read` it): The brief the lane works from.
- the variable `issueNumber` (through `read_data`): The number of the issue being worked.
- the variable `filed` (through `read_data`): The issues filed along the way.

## What to produce

- Write the file `pr.md`: The pull request's title line and text. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `waitingStep` through `submit_outputs`: What the human must do for the issue, one step per line. Plain text.
- Return the variable `filedNow` through `submit_outputs`: The issues the step filed, one per line; empty when none. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `fixed`: The lane's fix and pull request text passed the check. It needs `pr.md`. The run checks: `files["pr.md"].contains("#" + string(vars.issueNumber))`.
  - `fixNeedsRelease`: The lane found that the fix needs a lower layer's unreleased change. It needs `waitingStep`.
  - `fixStuck`: The lane could not fix the issue. It needs `waitingStep`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The issue trackers, pull requests and CI of the repositories, reached with gh. is reached with the `gh` command (Bash).
