Check that the claim of item `#<item>` holds up. The item is `items/<item>.json` in the tracker folder `tracker`; the codebase is the git repository at `repo` (work on a copy or a scratch branch; leave `main` as it was).

- For a bug (`kind` = `issue`), reproduce it from the reporter's steps (a small script or test against the code).
- For a PR (`kind` = `pr`), apply its diff on a scratch branch and run the relevant tests (`node --test`).

Write `verify.md`: what you ran, what happened, and the outcome, naming the code path when confirmed. Set `verification` to `confirmed`, `failed` (the claim does not hold) or `insufficient` (the report lacks the detail to try it). If the repository does not exist, write nothing.
