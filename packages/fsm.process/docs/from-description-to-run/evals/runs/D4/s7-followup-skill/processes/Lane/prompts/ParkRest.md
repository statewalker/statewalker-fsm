On each issue of issues that is not in taken, comment `Waiting on human:` another branch name is needed before the lane can start it. Return the comments' URLs, one per line.

## What to read

- `repo` (a start parameter, through `read_data`): The repository (owner/name).
- `issues` (a start parameter, through `read_data`): The lane's issues in order, each with its batch, note and the issues it builds on.
- the variable `taken` (through `read_data`): The issues the lane has taken.
- the variable `results` (through `read_data`): One table row per issue handled: issue, pull request, status.
- the variable `waiting` (through `read_data`): What waits on the human in this repository, one item per line.

## What to produce

- Return the variable `restComments` through `submit_outputs`: The Waiting on human comments on the issues not started, one URL per line. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `restParked`: The lane marked the remaining issues Waiting on human. It needs `restComments`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names.
