Before any grilling, check that the claim in `item.md` holds up, in the codebase at `repo`. Work in a scratch
copy inside your own folder (`git clone <repo> scratch/repo`), never in `repo` itself.

- For a bug (an issue): reproduce it from the reporter's steps.
- For a pull request (`itemKind` is `pr`): confirm the diff does what it claims: check out its branch (the
  item names it), run the relevant tests or commands.

Write `verify.md` with a line `Result: confirmed`, `Result: failed` (the claim does not hold, say why) or
`Result: insufficient` (the report lacks the detail to reproduce it), then the commands you ran with their
output, and for a confirmed claim the code path involved. Return the variable `verification` with the same
word. When `repo` cannot be read, write nothing.
