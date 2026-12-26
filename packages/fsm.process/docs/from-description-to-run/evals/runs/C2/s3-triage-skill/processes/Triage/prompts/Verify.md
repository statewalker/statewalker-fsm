Check that the claim of `item` holds, following the maintainer's `direction` when there is one. Work in a scratch copy (`scratch/` in your folder), never in `repo` itself. Run tracker commands only on the repository `repo` (`cd` there, and name the repository where the tool takes it: `gh … -R <owner/name>`, taken from the config). The tracker config is `trackerConfig` inside `repo`. Change nothing in the tracker or the repository.

- A bug: reproduce it from the reporter's steps.
- A `pr`: check it out and run the tests or commands that show whether the diff does what it claims.
- An enhancement: check what the request says of today's behaviour.

Write `verification.md` with `## What was run` (commands and steps) and `## What happened`.

Return:
- `result`: `confirmed`, `failed`, or `insufficient` when the item gives too little detail to check.
- `codePath`: the `path:line` that shows a confirmed claim; `""` otherwise.
- `finding`: the result in one or two sentences for the maintainer.
- `event`: `verified`, whatever the result.
