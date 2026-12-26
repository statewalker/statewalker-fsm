Merge the pull request with `expectedHeadSha` set to the head SHA in the gate record posted on it, then close the issue. Return the merge commit.

## What to read

- `repo` (a start parameter, through `read_data`): The repository, owner/name.
- the variable `pullRequest` (through `read_data`): The issue's pull request number.
- the variable `issue` (through `read_data`): The issue being worked on.

## What to produce

- Return the variable `mergeSha` through `submit_outputs`: The merge commit of the issue's pull request. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `merged`: The lane merged the pull request. It needs `mergeSha`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, issues, pull requests and CI runs on GitHub. is reached with the `gh` command (Bash).
