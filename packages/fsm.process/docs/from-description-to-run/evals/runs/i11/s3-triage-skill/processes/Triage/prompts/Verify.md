Check that the claim of item `number` holds up before anything else happens. The tracker is in the `tracker` variable (`node <tracker>/tracker.mjs show <number> --repo <repo>`), the codebase is the git working copy in `repo`.

- A bug: reproduce it from the reporter's steps, in the repository.
- A pull request (`itemKind` is `pr`): check out its branch in the repository, confirm the diff does what it claims, and run the relevant tests or commands (`node test/run.mjs`). Check `main` out again when done.

Write `verify.md` whose first line is `Result: confirmed`, `Result: failed` or `Result: insufficient`, followed by what you ran and what happened; when confirmed, name the code path. Return the variable `verification`: `confirmed`, `failed` (the claim does not hold) or `insufficient` (the report lacks the detail to try it). Change nothing on the tracker and leave no change in the repository.
