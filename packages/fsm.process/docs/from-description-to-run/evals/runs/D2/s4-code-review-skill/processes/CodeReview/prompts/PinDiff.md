In the folder repo, run `git rev-parse <pinnedPoint>`. If it does not resolve, say so in notice, with what git printed. Otherwise run `git diff <pinnedPoint>...HEAD` (three dots: against the merge-base). If the diff is empty, say so in notice. Otherwise return the commit in resolvedCommit and the output of `git log <pinnedPoint>..HEAD --oneline` in commits.

## What to read

- `repo` (a start parameter, through `read_data`): The folder of the repository under review; every git command runs in it.
- the variable `pinnedPoint` (through `read_data`): The fixed point the review uses.

## What to produce

- Return the variable `resolvedCommit` through `submit_outputs`: The commit the fixed point resolves to, as git rev-parse printed it. Plain text.
- Return the variable `commits` through `submit_outputs`: The commit list, as git log --oneline printed it. Plain text.
- Return the variable `notice` through `submit_outputs`: What the user is told when no review is made. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `pinned`: The review lead pinned a non-empty diff. It needs `resolvedCommit`, `commits`.
  - `fixedPointUnresolved`: The review lead found that git does not resolve the fixed point. It needs `notice`.
  - `diffEmpty`: The review lead found the diff empty. It needs `notice`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
