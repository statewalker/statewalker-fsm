Judge each finding in review.md by the rubric in docs/process/merging.md. A change that newly grants authority to requests that did not have it is class d, even when no data loss is shown. A test that exercises the code without the production path is no evidence for the fix: return in reproduction what the reviewer must reproduce through the shipped dependencies. Upgrade a "below the gate" note to high when it fails open; cheap fail-open fixes ride along in the same pull request. File a problem outside the issue's scope as a new issue in the project's own tracker, after a duplicate check, and list it in newIssues. Write verdict: each finding with its judged severity, reason and fix, the record rows with the gate line, and the decision (merge after any fixes, re-verify after a critical fix, or Waiting on human). Return record: the earlier record, then for each fix the exact record row, and the `<!-- gate: ... -->` line. For Waiting on human, give the exact steps in humanSteps; for a critical finding or a reproduction, give there what the human must decide if it is still open when the passes are spent.

## What to read

- `repo` (a start parameter, through `read_data`): The repository (owner/name).
- `workspace` (a start parameter, through `read_data`): The folder with the process documents and the checkouts.
- the file `review.md` (`Read` it): The reviewer's findings, each with the evidence.
- the variable `record` (through `read_data`): The pull request's gate record so far: each pass's rows and gate line.
- the variable `risk` (through `read_data`): The risks the change carries, by the rubric.
- the variable `pullRequest` (through `read_data`): The pull request in hand (URL), empty when none is open.
- the variable `ticket` (through `read_data`): The issue in hand; for a release, the version pull request.
- the variable `filedIssues` (through `read_data`): Every issue the lane filed along the way.

## What to produce

- Return the variable `verdict` through `submit_outputs`: Each finding with its judged severity, reason and fix, and the decision. Plain text.
- Return the variable `gateLine` through `submit_outputs`: The pull request's `<!-- gate: ... -->` line. Plain text.
- Return the variable `record` through `submit_outputs`: The pull request's gate record so far: each pass's rows and gate line. Plain text.
- Return the variable `reproduction` through `submit_outputs`: What the reviewer must reproduce through the shipped dependencies, empty when nothing is asked. Plain text.
- Return the variable `humanSteps` through `submit_outputs`: The exact steps the human must take. Plain text.
- Return the variable `newIssues` through `submit_outputs`: The issues this step filed for problems outside the issue's scope. A JSON list of strings.
- Return the variable `event` through `submit_outputs`, one of:
  - `mergeDecided`: The session decided the pull request may merge. It needs `verdict`, `gateLine`, `record`.
  - `criticalFound`: The session judged a finding critical. It needs `verdict`, `gateLine`, `record`, `humanSteps`.
  - `reproductionAsked`: The session found the fix's evidence skips the production path. It needs `verdict`, `gateLine`, `record`, `reproduction`, `humanSteps`.
  - `humanNeeded`: The session decided the pull request waits on the human. It needs `verdict`, `gateLine`, `record`, `humanSteps`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names.
