From rows, remaining and waitingLines, look at what was merged and at each unmerged issue. Decide whether origin/main is unsafe or broken to release without one of them. When it is, return in holdReason which issue and why. An issue that is merely unfinished is no reason.

## What to read

- `repository` (a start parameter, through `read_data`): The repository, owner/repo.
- `checkout` (a start parameter, through `read_data`): The path of the repository's checkout.
- the variable `rows` (through `read_data`): One table row per worked issue: issue, pull request, merged or waiting.
- the variable `remaining` (through `read_data`): The issues still to work, in order.
- the variable `waitingLines` (through `read_data`): The steps the human must take, each a line naming its issue.

## What to produce

- Return the variable `holdReason` through `submit_outputs`: Why the merged work must not be released; blank when it can be. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `releasable`: The lane found the merged work releasable.
  - `holdNeeded`: The lane found the merged work unsafe to release. It needs `holdReason`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The issue trackers, pull requests and CI of the repositories, reached with gh. is reached with the `gh` command (Bash).
