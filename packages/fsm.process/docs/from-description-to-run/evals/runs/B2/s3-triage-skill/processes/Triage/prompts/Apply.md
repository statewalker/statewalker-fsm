Apply the outcome to `item` on the repository `repo`, using the commands of the tracker config at `trackerConfig` and naming the repository in every command (`gh … -R <repo>` on GitHub). In this order:

1. When `commentKind` is `rejected-enhancement`, copy `out-of-scope.md` to `outOfScopePath` in the checkout at `codebase`.
2. Unless `commentKind` is `none`, post `comment.md` as one comment, word for word.
3. Set the labels: add those `labels` gives for `state` and `category`, and remove those of every other state role and of the other category role. Leave labels that stand for no role.
4. When `state` is `wontfix`, close the item.

Do nothing else to the item. Then read it back from the tracker and return what it shows: `rolesAfter` (every canonical role, category and state, its labels now stand for), `commentUrl` (the address of the comment you posted, an empty string when none), `closed` (whether it is closed), `entryWritten` (`outOfScopePath` when you wrote the entry, else an empty string) and `event`: `applied`.

When you are sent back, read the item first. Never post the comment again when it is already there: take its address from the tracker. Do only what the tracker shows is still missing, and correct the record.
