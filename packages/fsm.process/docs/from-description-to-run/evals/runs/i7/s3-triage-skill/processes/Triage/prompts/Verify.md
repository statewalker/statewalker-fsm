Before any grilling, check that the claim holds up, on the repository at `repo` (the tracker at `tracker` holds the item, `items/<n>.json`). Read `context.md`.

- a bug: reproduce it from the reporter's steps (run the code or the tests; `sh test.sh` runs the project's tests).
- a PR (`kind` is `pr`): confirm the diff does what it claims: check out its branch in a scratch worktree (`git -C <repo> worktree add <tmp> <branch>`), run the relevant tests or commands. Do not change `main`.
- an enhancement: check that the request is specific enough to build (what, where, for whom).

Report what happened in `verify.md`, with the sections `## Verdict` (one word) and `## What happened` (the commands run and their result; the code path when confirmed). Return `verdict`: `confirmed` (with the code path), `failed` (the claim does not hold up), or `insufficient` (not enough detail to check). If the repository cannot be read, write nothing.
