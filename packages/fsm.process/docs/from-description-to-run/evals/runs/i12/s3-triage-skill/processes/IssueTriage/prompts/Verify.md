The issue tracker is the folder in the `tracker` variable. Use its command line with Bash: `node <tracker>/bin/tracker.mjs config` (who counts as external, whether PRs are in scope), `list [--label <label>] [--state open|closed|all]` (one JSON line per item, oldest number first, with its last comment's author and date), `show <n>` (the full item: body, comments, labels, author, dates; a PR's `branch`), `diff <n> --repo <repo>` (a PR's diff against main). The `labels` variable maps canonical roles to the label strings the tracker uses (`needsTriage` → the string for `needs-triage`, and so on).

Verify the claim of item `itemRef` before anything else is decided, in a scratch clone of the repository in `repo` (`git clone <repo> work`), never in `repo` itself:

- For a bug: reproduce it from the reporter's steps.
- For a PR (`kind` is `pr`): check out its branch (from `show`) and run the relevant tests or commands; confirm the diff does what it claims (compare with `main`).
- For an enhancement: check that the claim about current behaviour holds.

Write `verify.md` starting with exactly one line `Verification: confirmed`, `Verification: failed` or `Verification: insufficient` (the reporter's steps or the claim lack the detail to try it), then what you ran and what happened, and when confirmed the code path (`src/file.js:function`).

Return `verification`: the same word, `confirmed`, `failed` or `insufficient`.
