Judge each finding by the rubric in docs/process/merging.md in the workspace. A change that newly grants authority to requests that did not have it is class d, even when no data loss is shown. A test that exercises the code without the production path is not evidence for the fix. Upgrade a "below the gate" note to high when it fails open; cheap fail-open fixes ride along in the same pull request. Write verdict.md: each finding with its severity and reason; for each fix the exact record row and the `<!-- gate: ... -->` line; the decision. Keep the rows of earlier passes. Decide merge, merge after a fix, re-verify after a critical fix, or Waiting on human. Problems outside the issue's scope become new issues in the project's own tracker after a duplicate check, never part of this pull request; return their references, one per line, in gateFiled, or `none`. Keep the references gateFiled already lists.

## What to read

- `repo` (a start parameter, through `read_data`): The repository.
- `pullRequest` (a start parameter, through `read_data`): The pull request's number.
- `workspace` (a start parameter, through `read_data`): The folder holding the process documents (docs/), the skill's templates (skill/) and the checkouts (repos/).
- the file `findings.md` (`Read` it): The reviewer's findings, or that there are none.
- the variable `reviewedSha` (through `read_data`): The last commit reviewed.
- the file `verdict.md` (`Read` it): The session's verdict and record: each finding's severity and reason, each fix's record row, the gate line and the decision. It may be absent: then go on without it.
- the variable `gateFiled` (through `read_data`): The issues the session filed for out-of-scope findings, one per line, or `none`. It may be absent: then go on without it.

## What to produce

- Write the file `verdict.md`: The session's verdict and record: each finding's severity and reason, each fix's record row, the gate line and the decision. It has the headings `## Findings`, `## Decision`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `gateFiled` through `submit_outputs`: The issues the session filed for out-of-scope findings, one per line, or `none`. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `mergeDecided`: The session decided to merge the pull request as it is. It needs `verdict.md`, `gateFiled`. The run checks: `files["verdict.md"].contains("<!-- gate:")`.
  - `fixDecided`: The session decided to merge after a fix. It needs `verdict.md`, `gateFiled`. The run checks: `files["verdict.md"].contains("<!-- gate:")`.
  - `reverifyDecided`: The session decided to re-verify after a critical fix. It needs `verdict.md`, `gateFiled`. The run checks: `files["verdict.md"].contains("<!-- gate:")`.
  - `waitDecided`: The session decided that the pull request waits on the human. It needs `verdict.md`, `gateFiled`. The run checks: `files["verdict.md"].contains("<!-- gate:")`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, issues, pull requests and CI runs on GitHub. is reached with the `gh` command (Bash).
