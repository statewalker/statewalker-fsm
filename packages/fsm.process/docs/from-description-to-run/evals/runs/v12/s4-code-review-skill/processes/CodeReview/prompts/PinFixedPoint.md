Take whatever the user said as the fixed point of the review.

Read with `read_data` the variables `fixedPoint` (passed at start; may be empty) and `request` (the user's words).

- When `fixedPoint` is not empty, it is the fixed point: copy it unchanged.
- Otherwise, take the commit SHA, branch name, tag or other ref (`main`, `HEAD~5`, etc.) the user named in `request` as what to review since, as they wrote it.
- When the user named none, do not guess one (no default branch, no "latest"): the user is asked next.

A spec path named in `request` is not a fixed point. Do not check that the ref exists: that comes next.

Outputs:

- `event`: `pinned` when there is a fixed point, else `unspecified`.
- `pinnedFixedPoint`: the fixed point when `pinned`; leave it unset or empty when `unspecified`.

## How the previous visit ended

When your last answer was sent back, change only what the reason names.

Done when `pinnedFixedPoint` holds what the user said, and is empty when they didn't specify one.
