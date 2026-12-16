Check that the claim of item `issueRef` (`itemKind`) holds up, before any grilling. `context.md` has
what the item says; `direction` holds the category and state the maintainer chose so far. The
repository is at `repo`; work in a scratch clone (`git clone <repo> /tmp/<name>`), never in `repo`
itself.

- For a bug, reproduce it from the reporter's steps.
- For a pull request, confirm the diff does what it claims: check out its branch (named by
  `tracker view <n>`) and run the relevant tests or commands.
- For an enhancement, confirm the behaviour asked for is missing.

Write `verify.md` whose first line is exactly `Result: confirmed`, `Result: failed` or
`Result: insufficient` (the report has too little detail to check: a strong needs-info signal),
followed by what you ran and what happened; when confirmed, name the code path (file and function).

Return `verification` through `submit_outputs`: the same word, `confirmed`, `failed` or
`insufficient`.
