Comment `Waiting on human:` followed by humanSteps on the version pull request. For a first publish, add the repository's own steps from release, and leave the pull request open: its publish would 404. Return the comment's URL.

## What to read

- `repo` (a start parameter, through `read_data`): The repository (owner/name).
- `release` (a start parameter, through `read_data`): The repository's release mechanics.
- the variable `pullRequest` (through `read_data`): The pull request in hand (URL), empty when none is open.
- the variable `humanSteps` (through `read_data`): The exact steps the human must take.
- the variable `waiting` (through `read_data`): What waits on the human in this repository, one item per line. It may be absent: then go on without it.

## What to produce

- Return the variable `waitingComment` through `submit_outputs`: The Waiting on human comment's URL. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `releaseWaitPosted`: The session commented what the release waits for. It needs `waitingComment`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names.
