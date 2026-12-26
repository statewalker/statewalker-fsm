The maintainer confirmed `target`. Apply it to the item on the tracker named by `trackerConfig`
(with `gh`, pass `-R <repo>` on every command). Read the item first and do only what is still
missing.

1. When `outOfScopeFile` is not empty, write the content of `entry.md` to that path in the checkout
   `repoDir`.
2. When `hasComment` is true, post `comment.md` as a comment, unchanged. Do not post it again if it is
   already there.
3. Set the labels: add the label `labels` gives for `target.category` and the one for `target.state`,
   and remove every other label that `labels` gives for a role. Leave all other labels alone.
4. When `target.state` is `wontfix`, close the item. Otherwise do not close or reopen it.

Then read the item back and return `event` `applied` with `labelsOnItem` (all its labels),
`commentUrl` (`""` when there was no comment), `closed` (whether it is closed now),
`outOfScopeWritten` (the path you wrote, or `""`) and `problem` `""`.

When the tracker or the checkout cannot be reached or refuses a change, return `event` `blocked` with
`problem` saying what failed and what was already done, and the other variables as they stand.
