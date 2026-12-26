Post the Record part of gate-record.md on the version pull request, merge it with expectedHeadSha set to the approved head gate-record.md gives, and return the merge commit.

## What to read

- `repo` (a start parameter, through `read_data`): The repository, owner/name.
- the file `gate-record.md` (`Read` it): The gate's record and approved head SHA for the pull request to merge.
- the variable `versionPr` (through `read_data`): The version pull request's number.

## What to produce

- Return the variable `versionCommit` through `submit_outputs`: The version pull request's merge commit. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `versionMerged`: The session merged the version pull request. It needs `versionCommit`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI, reached with gh. is reached with the `gh` command (Bash), on the resource the start parameter `reposDir` names.
