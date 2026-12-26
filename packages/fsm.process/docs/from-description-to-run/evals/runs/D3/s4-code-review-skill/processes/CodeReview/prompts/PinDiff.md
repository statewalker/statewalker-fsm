In the folder repo, run `git rev-parse <fixedPoint>`; when it does not resolve, claim unresolved. Run diffCommand with `--stat` added; when it prints nothing, claim emptyDiff. Then run `git log <fixedPoint>..HEAD --oneline` for commits. Return what git printed, unchanged. Change nothing in the repository.

## What to read

- `repo` (a start parameter, through `read_data`): The folder of the repository under review.
- the variable `fixedPoint` (through `read_data`): The ref the diff is taken from.
- the variable `diffCommand` (through `read_data`): The three-dot diff command every reviewer runs.

## What to produce

- Return the variable `resolvedCommit` through `submit_outputs`: The commit id git rev-parse printed for the fixed point. Plain text.
- Return the variable `diffStat` through `submit_outputs`: What the diff command prints with --stat: the files changed. Plain text.
- Return the variable `commits` through `submit_outputs`: The commits since the fixed point, one per line, as git log --oneline prints them. Plain text.
- Return the variable `failure` through `submit_outputs`: Why the review stopped at the fixed point: the command run and what git printed. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `pinned`: The fixed point and its non-empty diff passed the check. It needs `resolvedCommit`, `diffStat`, `commits`.
  - `noFixedPoint`: The review lead found that the fixed point does not resolve. It needs `failure`.
  - `nothingToReview`: The review lead found the diff empty. It needs `failure`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
