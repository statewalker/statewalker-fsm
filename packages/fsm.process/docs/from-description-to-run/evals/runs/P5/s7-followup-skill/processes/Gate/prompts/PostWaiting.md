Comment "Waiting on human:" followed by the lines of waitingSteps, unchanged, on the ticket; when ticket is blank, on the pull request. Leave the pull request open. Return the address of the comment.

## What to read

- `ticket` (a start parameter, through `read_data`): The issue the pull request resolves, owner/repo#n; blank for a version pull request.
- `repository` (a start parameter, through `read_data`): The repository, owner/repo.
- `pullRequest` (a start parameter, through `read_data`): The pull request's number.
- the variable `waitingSteps` (through `read_data`): One line per step the human must take, "- <issue or pull request>: <step>"; blank when cleared.

## What to produce

- Return the variable `commentUrl` through `submit_outputs`: The address of the Waiting on human comment. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `waitingPosted`: The session posted the waiting steps. It needs `commentUrl`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The issue trackers, pull requests and CI of the repositories, reached with gh. is reached with the `gh` command (Bash).
