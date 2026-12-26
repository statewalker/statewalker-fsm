In the repository folder, run `git rev-parse <base>`: when it does not resolve, claim noFixedPoint with what git printed in problem. Run diffCommand (three dots: against the merge-base): when it prints nothing, claim emptyDiff and say so in problem. Else return the commit rev-parse printed in fixedCommit and the output of `git log <base>..HEAD --oneline` in commits. Pass base as one quoted shell argument.

## What to read

- `repository` (a start parameter, through `read_data`): The folder of the git repository under review.
- the variable `base` (through `read_data`): The fixed point the diff is taken from.
- the variable `diffCommand` (through `read_data`): The diff command every reviewer runs.

## What to produce

- Return the variable `fixedCommit` through `submit_outputs`: The commit `git rev-parse` printed for the fixed point. Plain text.
- Return the variable `commits` through `submit_outputs`: The commit list, as `git log <fixed-point>..HEAD --oneline` prints it. Plain text.
- Return the variable `problem` through `submit_outputs`: What git printed when the fixed point did not resolve, or that the diff is empty. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `pinned`: The coordinator found the fixed point resolves and the diff is non-empty. It needs `fixedCommit`, `commits`.
  - `noFixedPoint`: The review has no fixed point that resolves. It needs `problem`.
  - `emptyDiff`: The coordinator found the diff empty. It needs `problem`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

Where the issues the commits refer to live. is reached with the `gh` command (Bash). When it cannot be reached, write nothing and return no event.
