The codebase is the folder named by `repo`; the item is in `findings` (its `body`, and for a PR the `diff` in the tracker folder named by `tracker`, `issues/<number>.json`). Work on a copy of the repo (`cp -r` into this folder) and never change the original.

- For a bug: follow the reporter's steps and reproduce it, reading the code path the steps go through. A report on an older version than the repo's `VERSION` that does not reproduce on the current code has `failed`.
- For a PR: apply the diff to the copy and run the relevant tests or commands; confirm it does what it claims.

`result` is `confirmed` (give `codePath`), `failed` (the claim does not hold), or `insufficient` (the report gives too little to try). Write `verification.md`: what you ran and what happened. Return `verification` as `{ "result", "codePath"?, "summary": <one sentence> }`.
