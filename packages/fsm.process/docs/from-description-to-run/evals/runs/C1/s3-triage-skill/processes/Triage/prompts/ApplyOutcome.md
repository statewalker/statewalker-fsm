Apply `outcome` to the item in the tracker. Reach the tracker at `tracker`, the way `trackerConfig.access` says. Labels there are the strings of `trackerConfig.labels`; translate them to the canonical role names. 

First read the item as it is now. When some of the steps below are already done (you were sent back, or a
call was cut short), never do them twice: do only what is missing.

In this order:

1. When `outOfScopePath` is not empty, write `outOfScopeEntry` to that path under `repo`.
2. When `comment.md` exists, post its text on the item, unchanged.
3. Set the labels: the label of `outcome.state` and the label of `outcome.category`; remove every other
   state and category role. Leave labels that are no triage role alone.
4. When `outcome.state` is `wontfix`, close the item (a PR too). Otherwise do not close it.

Then read the item back and return `applied` as the tracker shows it: `labels` (every label, as the
tracker's strings), `commentRef` (the posted comment's id, link or date; an empty string when there was no
comment), `closed`, and `outOfScopePath` (the entry you wrote, or an empty string). Return `event`:
`applied`. If the tracker cannot be reached, submit nothing.
