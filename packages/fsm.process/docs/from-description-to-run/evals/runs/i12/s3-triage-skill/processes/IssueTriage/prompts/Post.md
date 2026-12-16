The issue tracker is the folder in the `tracker` variable. Use its command line with Bash: `node <tracker>/bin/tracker.mjs config` (who counts as external, whether PRs are in scope), `list [--label <label>] [--state open|closed|all]` (one JSON line per item, oldest number first, with its last comment's author and date), `show <n>` (the full item: body, comments, labels, author, dates; a PR's `branch`), `diff <n> --repo <repo>` (a PR's diff against main). The `labels` variable maps canonical roles to the label strings the tracker uses (`needsTriage` → the string for `needs-triage`, and so on).

Apply the outcome to item `itemRef` on the tracker, in this order:

1. Labels: `label <n> --add <category label> --add <state label> --remove <label>…`, where the category label is `labels[targetCategory]`, the state label is the one for `targetState`, and every other state label the item carries is removed (an item carries exactly one category and one state label).
2. Unless `action` is `labels`: post `comment.md` as it is (`comment <n> comment.md`, using this folder's absolute path).
3. When `action` is `rejectEnhancement`: copy `out-of-scope.md` to `<repo>/.out-of-scope/<oosSlug>.md` and commit it in `repo` (`git -C <repo> add`, `commit -m "out-of-scope: <oosSlug>"`).
4. When `targetState` is `wontfix`: `close <n>`.

Then `show <n>` and write `posted.md` saying what the item now holds (labels, whether a comment was posted, open or closed, the .out-of-scope path).

Return `posted`: an object `{ "labels": [<every label the item carries now>], "commented": true|false, "closed": true|false, "outOfScope": ".out-of-scope/<slug>.md" or "" }`, from what `show` reports.
