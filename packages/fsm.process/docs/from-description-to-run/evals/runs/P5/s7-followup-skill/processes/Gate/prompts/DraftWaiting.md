The pull request stays open: a critical finding is still open after the third review, only a human can settle a finding, the fixes cannot reach green CI (stuckReason), or the evidence asked for is still missing. Return in waitingSteps one line per step the human must take to unblock it, exact enough to act on, each "- <ticket>: <step>", with <repository>#<pullRequest> in place of a blank ticket. Write record.md, keeping its rows, with a row for each finding still open and the gate line of docs/process/merging.md for this head and the decision to wait on human.

## What to read

- `repository` (a start parameter, through `read_data`): The repository, owner/repo.
- `pullRequest` (a start parameter, through `read_data`): The pull request's number.
- `ticket` (a start parameter, through `read_data`): The issue the pull request resolves, owner/repo#n; blank for a version pull request.
- `processRepo` (a start parameter, through `read_data`): The checkout of the root project, holding docs/projects.md, docs/process/ and docs/agents/.
- the variable `findings` (through `read_data`): The reviewer's findings, each with where it is, how it was reproduced and the evidence; says so when there are none.
- the file `verdict.md` (`Read` it): The verdict for the lane: each finding with its judged severity and reason, each fix with its exact record row, and the decision. It may be absent: then go on without it.
- the file `record.md` (`Read` it): The gate record: one row per finding of every pass, and the gate line. It may be absent: then go on without it.
- the variable `stuckReason` (through `read_data`): Why the lane could not bring the fixes to green CI. It may be absent: then go on without it.
- the variable `evidenceAsked` (through `read_data`): What the reviewer must reproduce through the shipped dependencies. It may be absent: then go on without it.
- the variable `head` (through `read_data`): The head commit of the pull request: the one handed back, then the one the last fixes made.

## What to produce

- Return the variable `waitingSteps` through `submit_outputs`: One line per step the human must take, "- <issue or pull request>: <step>"; blank when cleared. Plain text.
- Write the file `record.md`: The gate record: one row per finding of every pass, and the gate line. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `waitingDrafted`: The session's waiting steps passed the check. It needs `waitingSteps`, `record.md`. The run checks: `lines(trim(outputs.waitingSteps)).all(l, l.startsWith("- ") && l.contains("#")) && files["record.md"].contains("<!-- gate:")`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
