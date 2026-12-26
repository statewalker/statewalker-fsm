When the version pull request depends on a lower layer's version, wait until npm view serves it, with a background until-loop and a long timeout; if it does not come, do not merge, and return in humanSteps what is missing and the next step. Merge the version pull request with headSha as the expected head SHA. Return the merge commit.

## What to read

- `repo` (a start parameter, through `read_data`): The repository (owner/name).
- `release` (a start parameter, through `read_data`): The repository's release mechanics.
- the variable `pullRequest` (through `read_data`): The pull request in hand (URL), empty when none is open.
- the variable `headSha` (through `read_data`): The pull request's head commit with green CI.

## What to produce

- Return the variable `mergeCommit` through `submit_outputs`: The merge commit. Plain text.
- Return the variable `humanSteps` through `submit_outputs`: The exact steps the human must take. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `versionMerged`: The session merged the version pull request. It needs `mergeCommit`.
  - `lowerVersionMissing`: The session found a lower layer's version missing on npm. It needs `humanSteps`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names.

The npm registry. is reached with the `npm` command (Bash).
