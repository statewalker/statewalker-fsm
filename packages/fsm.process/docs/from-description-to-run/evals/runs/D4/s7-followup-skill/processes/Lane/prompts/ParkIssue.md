Comment `Waiting on human:` with the exact steps of humanSteps on the ticket. Leave the pull request open. Return the comment's URL.

## What to read

- `repo` (a start parameter, through `read_data`): The repository (owner/name).
- the variable `ticket` (through `read_data`): The issue in hand; for a release, the version pull request.
- the variable `pullRequest` (through `read_data`): The pull request in hand (URL), empty when none is open.
- the variable `humanSteps` (through `read_data`): The exact steps the human must take.
- the variable `results` (through `read_data`): One table row per issue handled: issue, pull request, status. It may be absent: then go on without it.
- the variable `heldBack` (through `read_data`): The issues left waiting on the human. It may be absent: then go on without it.
- the variable `waiting` (through `read_data`): What waits on the human in this repository, one item per line. It may be absent: then go on without it.

## What to produce

- Return the variable `waitingComment` through `submit_outputs`: The Waiting on human comment's URL. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `parked`: The lane marked the ticket Waiting on human. It needs `waitingComment`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names.
