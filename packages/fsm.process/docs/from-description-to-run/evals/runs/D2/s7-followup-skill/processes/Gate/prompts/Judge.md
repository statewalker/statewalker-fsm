Judge each finding of findings.md by the rubric in docs/process/merging.md under projectRoot. A change that newly grants authority to requests that did not have it is class d, even with no data loss shown. A test that skips the production path is no evidence for the fix: have it re-verified through the shipped dependencies. A "below the gate" note that fails open is high; cheap fail-open fixes ride along in this pull request. File problems outside the issue's scope as new issues after a duplicate check, and list them under Filed issues. Write verdict.md, keeping earlier passes: under Findings each finding with severity and reason; under Record, for each fix, the exact record row, and the `<!-- gate: ... -->` line. Then decide: merge, merge after a fix, re-verify after a critical fix, or Waiting on human.

## What to read

- `projectRoot` (a start parameter, through `read_data`): The folder holding the process documents and REVIEWER-BRIEF.md.
- `repo` (a start parameter, through `read_data`): The repository, owner/name.
- `pr` (a start parameter, through `read_data`): The pull request's number.
- `ticket` (a start parameter, through `read_data`): The issue the pull request resolves (a version pull request: itself).
- the file `findings.md` (`Read` it): The reviewer's findings on this pass.
- the file `verdict.md` (`Read` it): The verdict: every pass's findings with judged severity and reason, the record rows with the gate line, the issues filed. It may be absent: then go on without it.

## What to produce

- Write the file `verdict.md`: The verdict: every pass's findings with judged severity and reason, the record rows with the gate line, the issues filed. It has the headings `## Findings`, `## Record`, `## Filed issues`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `mergeNow`: The session decided to merge the head as reviewed. It needs `verdict.md`. The run checks: `files["verdict.md"].contains("<!-- gate:")`.
  - `fixThenMerge`: The session decided to merge after a fix. It needs `verdict.md`. The run checks: `files["verdict.md"].contains("<!-- gate:")`.
  - `criticalFix`: The session asked for a critical fix and its re-verification. It needs `verdict.md`. The run checks: `files["verdict.md"].contains("<!-- gate:")`.
  - `needsHuman`: The session decided the pull request waits on a human. It needs `verdict.md`. The run checks: `files["verdict.md"].contains("<!-- gate:")`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI, reached with gh. is reached with the `gh` command (Bash), on the resource the start parameter `reposDir` names.
