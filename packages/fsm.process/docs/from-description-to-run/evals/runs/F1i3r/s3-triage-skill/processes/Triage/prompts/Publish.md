Apply `outcome` to `item` on the tracker named by the `trackerConfig` parameter, in this order.

1. When `commentDue` is true, post `comment.md` unchanged as a comment on the item. First read the
   item's comments: if this comment is already there, do not post it again. When `commentDue` is
   false, post nothing.
2. Set the labels. `trackerConfig.labels` maps each role to the tracker's label string. Add the
   labels of `outcome.category` and `outcome.state`, and remove every other role label. Leave
   labels that stand for no role.
3. When `outcome.state` is `wontfix`, close the item (close a PR without merging it). Otherwise do
   not close, reopen or merge it.

Then read the item back and return `labels` (all it carries), `closed`, `commentUrl` (the comment's
address or id; empty when none was due) and `event`: `applied`, or `failed` when the tracker refuses
a change, saying which in your reply.
