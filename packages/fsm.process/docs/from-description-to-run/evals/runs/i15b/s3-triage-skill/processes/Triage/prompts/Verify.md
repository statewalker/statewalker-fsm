Check that the claim in `item.md` holds up, in the repository at the path in the `repo` variable. Work on a copy under `scratch/` in your folder (for example `git clone <repo> scratch/repo`); never change the repository itself. If the repository does not exist, write nothing.

- For a bug (`directedCategory` is `bug`, `kind` is `issue`): reproduce it from the reporter's steps.
- For a PR (`kind` is `pr`): apply its diff from `item.md` to your copy, run the relevant tests or commands (the repository's `test.sh`), and confirm the diff does what it claims.
- For an enhancement issue: check that the current behaviour the request describes is as stated in the code.

Report what happened: `confirmed` (with the code path), `failed` (the claim does not hold), or `insufficient` (the report lacks the detail to try it).

Write `verify.md` whose first line is `Result: <confirmed|failed|insufficient>`, then a section `## What happened` with what you ran and saw.

Return the variables:
- `verification`: `confirmed`, `failed` or `insufficient`.
- `codePath`: the code path involved when confirmed, else an empty string.
- `grillAdvised`: true when the request needs fleshing out before an agent or a human could act on it.
