Read verdict.md and docs/process/prevention.md in the processRepo folder. In the checkout, on headBranch, apply each fix the verdict asks for and nothing else, its failing test first. Push, and wait for the check runs on the new head with a background until-loop and a long timeout. On a CI flake re-run only the failed jobs; never retry inside a test or push an empty commit. Use port 0; stop only processes you started yourself, never by name. Then complete record.md: the fix in each row, and the gate line as docs/process/merging.md wants it for the new head. Return the full SHA of the new head, the check runs in ci, and in fixed one line per finding fixed, starting with "- ". Return in problems each flake met and each problem outside the scope of the pull request, one per line; do not fix them here. When the fixes cannot reach green CI, return stuckReason and in head the last commit pushed.

## What to read

- `repository` (a start parameter, through `read_data`): The repository, owner/repo.
- `checkout` (a start parameter, through `read_data`): The path of the repository's checkout.
- `pullRequest` (a start parameter, through `read_data`): The pull request's number.
- `headBranch` (a start parameter, through `read_data`): The pull request's branch, where fixes are pushed.
- `processRepo` (a start parameter, through `read_data`): The checkout of the root project, holding docs/projects.md, docs/process/ and docs/agents/.
- the file `verdict.md` (`Read` it): The verdict for the lane: each finding with its judged severity and reason, each fix with its exact record row, and the decision.
- the file `record.md` (`Read` it): The gate record: one row per finding of every pass, and the gate line.
- the variable `toFile` (through `read_data`): Every out-of-scope problem and CI flake of the gate, one per line; blank when none.
- the variable `fixedFindings` (through `read_data`): Every finding fixed in this gate, one per line.

## What to produce

- Return the variable `head` through `submit_outputs`: The head commit of the pull request: the one handed back, then the one the last fixes made. Plain text.
- Return the variable `ci` through `submit_outputs`: The check runs on the new head, all green. Plain text.
- Return the variable `fixed` through `submit_outputs`: The findings fixed in this step, one per line starting with "- ". Plain text.
- Write the file `record.md`: The gate record: one row per finding of every pass, and the gate line. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `stuckReason` through `submit_outputs`: Why the lane could not bring the fixes to green CI. Plain text.
- Return the variable `problems` through `submit_outputs`: Problems outside the pull request's scope and CI flakes met in this step, one per line; empty when none. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `fixesGreen`: The lane's fixes are pushed with green CI. It needs `head`, `ci`, `fixed`, `record.md`. The run checks: `files["record.md"].contains("<!-- gate:")`.
  - `fixesStuck`: The lane could not bring the fixes to green CI. It needs `stuckReason`, `head`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The issue trackers, pull requests and CI of the repositories, reached with gh. is reached with the `gh` command (Bash).
