Apply the `plan` variable to item `plan.item` on the tracker in the `tracker` variable (`node <tracker>/tracker.mjs help`):

1. Labels: add every label in `plan.add` and remove every label in `plan.remove` (`label <number> --add <label> --remove <label>`).
2. When `plan.comment` is true, post `comment.md` as it is (`comment <number> comment.md`).
3. When `plan.outOfScope` is true, write `out-of-scope.md` to `.out-of-scope/<outOfScopeSlug>.md` in the repository (`repo` variable), as the guide at `outOfScopeGuide` says, and commit it.
4. When `plan.close` is true, close the item (`close <number>`).

Write `posted.md`: one line per change made, and one line per change the tracker refused with its message. Return the variable `posted`: `{ "add": [labels added], "remove": [labels removed], "commented": true|false, "closed": true|false, "outOfScopeFile": ".out-of-scope/<slug>.md" or "" }`, reporting only what the tracker accepted.
