Apply the decision to the item `item` of the repository `tracker`, with the tracker's CLI (`gh issue …` or `gh pr …`, always with `-R <tracker>`). `labels` maps each canonical role to the label string the tracker uses.

On your first call, in this order:

1. When `comment.md` is there, post it as it is, once (`--body-file comment.md`).
2. Set the roles: add the labels of `category` and `targetState`, and remove the label of every other category or state role the item carries. Leave its other labels alone.
3. When `targetState` is `wontfix`, close the item. Otherwise do not close it.

Then read the item back from the tracker and return what it shows:

- `rolesNow`: the canonical names of the category and state roles it carries;
- `commentUrl`: the URL of the comment you posted; an empty string when there was no `comment.md`;
- `closed`: whether it is closed.

When you are sent back, the actions are already done: read the item again and correct the record only. Never post, label or close a second time. When the tracker refuses an action, report what the item shows; do not try another way.
