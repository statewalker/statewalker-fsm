The issue tracker is the folder in the `tracker` variable. Use its command line with Bash: `node <tracker>/bin/tracker.mjs config` (who counts as external, whether PRs are in scope), `list [--label <label>] [--state open|closed|all]` (one JSON line per item, oldest number first, with its last comment's author and date), `show <n>` (the full item: body, comments, labels, author, dates; a PR's `branch`), `diff <n> --repo <repo>` (a PR's diff against main). The `labels` variable maps canonical roles to the label strings the tracker uses (`needsTriage` → the string for `needs-triage`, and so on).

The maintainer asked to move item `itemRef` to `targetRole` directly: trust them, no grilling. Read the item and write `plan.md` with what you are about to do:

- `## Role changes`: the labels to add and remove (the target's state label, the category label, every other state label removed), using the tracker's label strings.
- `## Comment`: the comment the target needs (`ready-for-agent`: an agent brief if the maintainer wants one, you will be asked; `ready-for-human`: a brief noting why it can't be delegated; `needs-info`: triage notes; `wontfix`: an explanation by reason; `needs-triage`: none), or "None".
- `## Close`: whether the item is closed (only for `wontfix`).

Return `currentState`: the canonical state role the item carries now (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`), or `none` when it has no state label; and `category`: `bug` or `enhancement` (from its category label, else from what it asks).

If the item does not exist, write nothing and stop.
