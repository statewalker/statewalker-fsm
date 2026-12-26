Post the Record part of gate-record.md, with its `<!-- gate: ... -->` line, on the pull request. Merge it with expectedHeadSha set to the approved head gate-record.md gives, then close issue. Return the merge commit and the issue's state.

## What to read

- `repo` (a start parameter, through `read_data`): The repository, owner/name.
- the file `gate-record.md` (`Read` it): The gate's record and approved head SHA for the pull request to merge.
- the variable `pr` (through `read_data`): The issue's pull request number.
- the variable `issue` (through `read_data`): The issue being worked, owner/repo#n.

## What to produce

- Return the variable `mergeCommit` through `submit_outputs`: The issue's merge commit. Plain text.
- Return the variable `issueState` through `submit_outputs`: The issue's state after the merge. Exactly one of `open`, `closed`.
- Return the variable `event` through `submit_outputs`, one of:
  - `merged`: The lane's merge resolved the issue. It needs `mergeCommit`, `issueState`. The run checks: `outputs.issueState == "closed"`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI, reached with gh. is reached with the `gh` command (Bash), on the resource the start parameter `reposDir` names.
