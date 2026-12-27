Read the rubric and the record form in docs/process/merging.md of the processRepo folder. Judge each finding yourself; the severity the reviewer gave does not bind you. A change that newly grants authority to requests that did not have it is class d, even when no data loss is shown: unreadable responses do not lower a newly opened hole. A note "below the gate" that fails open is high; cheap fail-open fixes ride along in this pull request. A test that skips the production path is not evidence for the fix: when the evidence rests on one, choose evidenceMissing and say in evidenceAsked what to reproduce through the shipped dependencies. Otherwise write record.md, keeping the rows of earlier passes, with a row per finding and the gate line for this pass and head; and verdict.md for the lane: each finding with its judged severity and reason, for each fix its exact record row and the gate line, and the decision. Choose criticalFound when a critical finding is open, fixesAsked when only lesser ones need a fix, mergeAsIs when none does, and humanNeeded when only a human can settle a finding. Return in problems what lies outside the scope of the pull request, one per line: it never rides along here.

## What to read

- `repository` (a start parameter, through `read_data`): The repository, owner/repo.
- `pullRequest` (a start parameter, through `read_data`): The pull request's number.
- `ticket` (a start parameter, through `read_data`): The issue the pull request resolves, owner/repo#n; blank for a version pull request.
- `risk` (a start parameter, through `read_data`): The risk the change carries, which the reviewer tries to break.
- `processRepo` (a start parameter, through `read_data`): The checkout of the root project, holding docs/projects.md, docs/process/ and docs/agents/.
- the variable `findings` (through `read_data`): The reviewer's findings, each with where it is, how it was reproduced and the evidence; says so when there are none.
- the variable `head` (through `read_data`): The head commit of the pull request: the one handed back, then the one the last fixes made.
- the file `record.md` (`Read` it): The gate record: one row per finding of every pass, and the gate line. It may be absent: then go on without it.
- the variable `toFile` (through `read_data`): Every out-of-scope problem and CI flake of the gate, one per line; blank when none.

## What to produce

- Write the file `verdict.md`: The verdict for the lane: each finding with its judged severity and reason, each fix with its exact record row, and the decision. Read it first when it exists (Write refuses to replace a file you have not read).
- Write the file `record.md`: The gate record: one row per finding of every pass, and the gate line. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `evidenceAsked` through `submit_outputs`: What the reviewer must reproduce through the shipped dependencies. Plain text.
- Return the variable `problems` through `submit_outputs`: Problems outside the pull request's scope and CI flakes met in this step, one per line; empty when none. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `mergeAsIs`: The session's verdict asks for no fix. It needs `record.md`, `verdict.md`. The run checks: `files["record.md"].contains("<!-- gate:")`.
  - `fixesAsked`: The session's verdict asks for fixes, none of them critical. It needs `record.md`, `verdict.md`. The run checks: `files["record.md"].contains("<!-- gate:")`.
  - `criticalFound`: The session's verdict holds an open critical finding. It needs `record.md`, `verdict.md`. The run checks: `files["record.md"].contains("<!-- gate:")`.
  - `evidenceMissing`: The session found the evidence does not go through the production path. It needs `evidenceAsked`.
  - `humanNeeded`: The session's verdict leaves the pull request to a human. It needs `record.md`, `verdict.md`. The run checks: `files["record.md"].contains("<!-- gate:")`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The issue trackers, pull requests and CI of the repositories, reached with gh. is reached with the `gh` command (Bash).
