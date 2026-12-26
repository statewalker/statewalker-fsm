Read `item`, `itemType`, `tracker`, `labels`, `category` and `target` with `read_data`, and `comment.md` if it exists. `labels` maps each canonical role to the tracker's label string.

Apply the outcome to item `#<item>` on the tracker, always naming the repository (`-R <tracker>`), with `gh issue …` for an issue and `gh pr …` for a PR:

1. Roles: the item must carry exactly the label of `category` and the label of `target` among the role labels: add those two, remove every other role label it carries (`gh issue edit <item> -R <tracker> --add-label "<a>,<b>" --remove-label "<c>,<d>"`). Leave other labels alone.
2. If `comment.md` exists, post it as it is: `gh issue comment <item> -R <tracker> --body-file comment.md`. Post nothing else.
3. If `target` is `wontfix`, close the item: `gh issue close <item> -R <tracker>`.

Then read the item again (`gh issue view <item> -R <tracker> --json labels,state`) and return the variable `record`: `{ "labels": [<the label strings it now carries>], "comment": "<the posted comment's id or URL, or empty>", "closed": <true|false> }`, as the tracker shows them. Write `posted.md`: the commands you ran and what each printed.

If the previous visit ended with a reason, do not act again: only read the item again and return the record as the tracker shows it now.
