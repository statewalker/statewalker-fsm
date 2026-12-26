Merge the version pull request at the head SHA in the gate record posted on it, and return the merge commit.

## What to read

- `repo` (a start parameter, through `read_data`): The repository, owner/name.
- the variable `versionPull` (through `read_data`): The version pull request's number.

## What to produce

- Return the variable `versionMergeSha` through `submit_outputs`: The merge commit of the version pull request. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `versionMerged`: The session merged the version pull request. It needs `versionMergeSha`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, issues, pull requests and CI runs on GitHub. is reached with the `gh` command (Bash).
