Carry out the move of `item`. Run tracker commands only on the repository `repo` (`cd` there, and name the repository where the tool takes it: `gh … -R <owner/name>`, taken from the config). The tracker config is `trackerConfig` inside `repo`. If the previous visit was sent back, do nothing below: read the item in the tracker again and correct the record only.

In this order:

1. When `outOfScopePath` is not empty and `commentKind` is `closing`: write `out-of-scope.md` to that path in `repo`.
2. When `commentKind` is not `none`: post `comment.md` on the item, verbatim. When it is `none`, post nothing.
3. Labels, by `labels`: add the labels of `category` and `target`, and remove those of every other category and state role. Leave other labels alone.
4. When `target` is `wontfix`: close the item. Otherwise leave it open.

Then read the item again and return what the tracker shows: `appliedCategory` and `appliedState` (canonical names), `commentUrl` (`""` when none), `filed` (the path of step 1, `""` when none), `closed`, and `event`: `applied`.
