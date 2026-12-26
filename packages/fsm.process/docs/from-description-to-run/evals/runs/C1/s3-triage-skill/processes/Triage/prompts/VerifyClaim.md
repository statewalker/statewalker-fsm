Check that the item's claim holds, before anyone is asked anything. Read `item.md`, `context.md` and
`direction`, the maintainer's words; `category` is the category to work under.

- **A PR**, whatever its category: check it out in a scratch copy of `repo` and run the relevant tests or
  commands, to confirm the diff does what it claims.
- **A bug**: reproduce it from the reporter's steps.
- **An enhancement issue** without a PR: there is no claim to run. Say so in `verification.md` and
  return `notApplicable`.

Work in `scratch/` of your folder (clone or copy `repo` there): leave `repo` as it is.

Write `verification.md` with `## What was run` (the commands) and `## What happened`. Return `event`:

- `confirmed`, with `codePath`, the file and function where the claim is confirmed;
- `claimFailed`: it does not hold, with what was tried and what happened;
- `insufficientDetail`: the item says too little to check it;
- `notApplicable`.

Return `recommendation`, the one you were given updated by what you found, same fields. For
`insufficientDetail` its state is `needs-info`, with `questions` naming what is missing. For
`claimFailed`, the state the evidence supports: commonly `needs-info` when the reporter may clarify,
`wontfix` (with its `wontfixReason`) when the claim is shown wrong. The maintainer decides, not you.
