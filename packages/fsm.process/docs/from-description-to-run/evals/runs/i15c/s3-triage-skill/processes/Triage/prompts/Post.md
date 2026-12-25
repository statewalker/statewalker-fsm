Read the variables `issue`, `plan` and `tracker` with `read_data`, and the file `comment.md` when `plan.comment` is not `none`. `tracker` is the issue tracker's command-line client (run `<tracker> help`).

Apply the plan to item `issue`, in this order:

1. Labels: `<tracker> label <issue>` with `--add` for each of `plan.add` and `--remove` for each of `plan.remove` (quote label strings: they may hold spaces).
2. When `plan.comment` is not `none`: post `comment.md` exactly as it stands, `<tracker> comment <issue> --body-file comment.md`.
3. When `plan.close` is true: `<tracker> close <issue>`.

If the tracker refuses a step, do not retry it and do not go on to the next one.

Then read the item back with `<tracker> view <issue>` and return the variable `posted`: `{ "labels": [<its labels as the tracker shows them>], "comment": "<the id of the comment you posted, or null>", "closed": <true or false> }`.
