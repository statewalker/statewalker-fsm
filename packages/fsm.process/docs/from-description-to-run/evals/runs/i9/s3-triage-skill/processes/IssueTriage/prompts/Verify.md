Before any grilling, check that the claim of item `item` holds up, in the repository `repo` (read `context.md` for what the item says; the tracker `tracker` has the full item: `tracker.sh show N`).

- For a bug: reproduce it from the reporter's steps (run the code, e.g. with `node`).
- For a pull request (`kind` is `pr`): confirm the diff does what it claims: check out its branch in a scratch copy or worktree of the repository, run the relevant tests or commands (the repository's `test.sh`), and leave the repository on `main`.
- For an enhancement: confirm the behaviour it asks for is indeed missing.

Report what happened as one of: `confirmed` (the claim holds; name the code path), `failed` (it does not hold), or `insufficient` (the report lacks the detail to check it).

Write `verify.md` whose first line is `Result: confirmed`, `Result: failed` or `Result: insufficient`, followed by what you ran and what you saw.

Return the variables `verification` (the same word) and, when it is `confirmed`, `codePath` (the file and function where the behaviour lives).

If the repository folder does not exist, write nothing and stop.
