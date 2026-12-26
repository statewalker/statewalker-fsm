When note names a lower-layer release the issue needs, wait until npm view serves it, with a background until-loop and a long timeout; if it does not come, do not merge, and return in humanSteps what is missing and the next step. Merge the pull request with headSha as the expected head SHA, then close the issue. Return the merge commit and the issue's state as the tracker shows it.

## What to read

- `repo` (a start parameter, through `read_data`): The repository (owner/name).
- the variable `pullRequest` (through `read_data`): The pull request in hand (URL), empty when none is open.
- the variable `headSha` (through `read_data`): The pull request's head commit with green CI.
- the variable `ticket` (through `read_data`): The issue in hand; for a release, the version pull request.
- the variable `verdict` (through `read_data`): Each finding with its judged severity, reason and fix, and the decision.
- the variable `note` (through `read_data`): The note on the issue in hand.
- the variable `results` (through `read_data`): One table row per issue handled: issue, pull request, status. It may be absent: then go on without it.
- the variable `gateFindings` (through `read_data`): The verdicts of the merged pull requests: the gate findings fixed before merging. It may be absent: then go on without it.

## What to produce

- Return the variable `mergeCommit` through `submit_outputs`: The merge commit. Plain text.
- Return the variable `closedIssue` through `submit_outputs`: The closed issue's state as the tracker shows it. Plain text.
- Return the variable `humanSteps` through `submit_outputs`: The exact steps the human must take. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `fixMerged`: The lane closed the issue by its merged pull request. It needs `mergeCommit`, `closedIssue`.
  - `lowerReleaseMissing`: The lane found the lower-layer release the issue needs missing. It needs `humanSteps`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names.

The npm registry. is reached with the `npm` command (Bash).
