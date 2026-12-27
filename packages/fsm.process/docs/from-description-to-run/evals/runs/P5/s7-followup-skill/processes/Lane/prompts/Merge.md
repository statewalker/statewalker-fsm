Squash-merge the pull request with clearedHead as the expected head SHA, never at another head. Return the merge commit. When GitHub refuses the merge, leave the pull request open and return in waitingStep the exact steps the human must take, one per line, with the reason of the refusal.

## What to read

- `repository` (a start parameter, through `read_data`): The repository, owner/repo.
- the variable `clearedHead` (through `read_data`): The head the gate cleared, merged as expectedHeadSha.
- the variable `pullRequest` (through `read_data`): The number of the issue's pull request; 0 before it is opened.

## What to produce

- Return the variable `lastMerge` through `submit_outputs`: The merge commit of the lane's last merged pull request; blank before the first. Plain text.
- Return the variable `waitingStep` through `submit_outputs`: What the human must do for the issue, one step per line. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `merged`: The lane merged the pull request. It needs `lastMerge`. The run checks: `size(trim(outputs.lastMerge)) >= 7`.
  - `mergeRefused`: The lane's merge was refused. It needs `waitingStep`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The issue trackers, pull requests and CI of the repositories, reached with gh. is reached with the `gh` command (Bash).
