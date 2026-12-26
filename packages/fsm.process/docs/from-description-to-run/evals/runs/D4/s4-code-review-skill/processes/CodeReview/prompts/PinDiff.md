In the repository repo, run `git rev-parse` on fixedPointRef: when it does not resolve, claim noDiff. Run diffCommand: when it prints nothing, claim noDiff. Then run logCommand and return its lines in commits, adding under a line the rest of that commit's message when it has any, and return the current branch's name in branch (HEAD when detached). For noDiff, say in notice which fixed point failed and whether it does not resolve or its diff is empty. Change nothing in the repository.

## What to read

- `repo` (a start parameter, through `read_data`): The path of the repository under review, checked out at HEAD.
- the variable `fixedPointRef` (through `read_data`): The fixed point the review compares HEAD with.
- the variable `diffCommand` (through `read_data`): The diff command, three-dot, captured once.
- the variable `logCommand` (through `read_data`): The command listing the commits.

## What to produce

- Return the variable `commits` through `submit_outputs`: The commit list as the log command prints it, with each commit's full message where it says more. Plain text.
- Return the variable `branch` through `submit_outputs`: The name of the branch under review. Plain text.
- Return the variable `notice` through `submit_outputs`: What the user is told when no review runs. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `pinned`: The coordinator's commit list of a non-empty diff passed the check. It needs `commits`, `branch`.
  - `noDiff`: The coordinator found that the fixed point gives no diff to review. It needs `notice`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
