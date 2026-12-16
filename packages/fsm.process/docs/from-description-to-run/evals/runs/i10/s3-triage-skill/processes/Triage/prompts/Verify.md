Check that the claim of item `item` holds up before any grilling. The repository is at `repo` (work
in a temporary clone or worktree; never commit to it); the tracker is `node <tracker>/tracker.mjs
show <n>`.

- For a bug, reproduce it from the reporter's steps (a short `node -e` script against the code is
  fine).
- For a pull request, check out its branch and confirm the diff does what it claims: run the relevant
  tests or commands (`npm test`).
- For an enhancement, confirm the current behaviour the request describes.

Write `verify.md`: what you ran, what happened, and the code path. Return `verification`:
`confirmed` (with the code path in `verify.md`), `failed` (it does not hold up), or `insufficient`
(the report lacks the detail to try it: a strong needs-info signal).
