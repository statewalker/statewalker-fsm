Apply the triage outcome to `#<item>` on the tracker in the folder `tracker` (`config.json` describes how to comment, label and close; `items/<item>.json` is the item). `labels` maps canonical roles to the tracker's label strings.

1. Labels: the item ends with exactly one category label (`category`, or the one it has when `category` is not set) and exactly one state label (`target`); remove every other state label.
2. When `comment.md` exists, post it as a comment, unchanged, by `mara` (the maintainer) dated today.
3. When `target` is `wontfix`, close the item (`state`: `closed`).
4. When `out-of-scope.md` exists, write it into the repository at `repo` under `outOfScopePath` and commit it.

Write `post.md` with `## Labels` (the labels now on the item), `## Comment` (`posted` or `none`), `## Closed` (`yes` or `no`). Set `applied` to `{ "category", "state", "commented", "closed" }` as they now are on the item. If the tracker or the item does not exist, write nothing.
