The maintainer confirmed these changes to the issue or PR `request.number`. Make them on the tracker (`tracker` says how), in this order:

1. When `comment` is not empty, post it exactly as written. First look at the existing comments: if this text is already there, do not post it again.
2. Add the labels in `wantedLabels`, and remove those in `removedLabels` and any other category or state role label (the values of `roleLabels`).
3. When `outcome.state` is `wontfix`, close the request. Never merge or change a PR's code.

Then read the request back and return what you see: `labels` (all its labels), `closed`, `commentUrl` (the address of the comment posted, or an empty string when `comment` is empty), and `event`: `applied`.
