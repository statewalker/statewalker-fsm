Use the rubric in docs/process/merging.md in workspace. A change that newly grants authority to requests that did not have it is class d, even with no data loss shown. A test that skips the production path is no evidence for the fix. Raise a "below the gate" note to high when it fails open; cheap fail-open fixes ride along. In verdict.md give each finding's severity and reason and, for each fix, the exact record row and the `<!-- gate: ... -->` line. List problems outside the change's scope apart, to be filed. Return in fixes this pull request's findings to fix, with those of its earlier passes. Choose cleared when nothing needs fixing, fixAsked when no fix is critical, criticalFix when one is, needsHuman when only a human can settle it, with the exact steps in verdict.md.

## What to read

- `workspace` (a start parameter, through `read_data`): The folder holding the process documents and briefs.
- the file `findings.md` (`Read` it): The reviewer's findings, each with its evidence.
- the variable `pullRequest` (through `read_data`): The address of the pull request handed back.
- the variable `headSha` (through `read_data`): The pull request's head SHA, whose CI is green.
- the variable `handbackKind` (through `read_data`): Whether the pull request handed back is an issue's or the version one.
- the variable `fixes` (through `read_data`): The findings to fix on this pull request, all passes together; empty when there are none. It may be absent: then go on without it.
- the file `verdict.md` (`Read` it): The judged findings, the record rows with the gate line, and the decision. It may be absent: then go on without it.

## What to produce

- Write the file `verdict.md`: The judged findings, the record rows with the gate line, and the decision. It has the headings `## Findings`, `## Record`, `## Decision`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `fixes` through `submit_outputs`: The findings to fix on this pull request, all passes together; empty when there are none. A JSON list of strings.
- Return the variable `event` through `submit_outputs`, one of:
  - `cleared`: The session cleared the pull request to merge with no fix. It needs `verdict.md`. The run checks: `size(outputs.fixes) >= 0 && files["verdict.md"].contains("<!-- gate:")`.
  - `fixAsked`: The session asked for fixes, none critical. It needs `verdict.md`. The run checks: `size(outputs.fixes) >= 0 && files["verdict.md"].contains("<!-- gate:")`.
  - `criticalFix`: The session asked for a critical fix. It needs `verdict.md`. The run checks: `size(outputs.fixes) >= 0 && files["verdict.md"].contains("<!-- gate:")`.
  - `needsHuman`: The session left the pull request to the human. It needs `verdict.md`. The run checks: `size(outputs.fixes) >= 0 && files["verdict.md"].contains("<!-- gate:")`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
