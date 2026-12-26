The maintainer confirmed these changes to `item`. Make exactly them, on the tracker that
`trackerConfig.tracker` names (name the project in every command). `trackerConfig.labels` maps each
canonical role to its label string. Look at the item first: a step already done is not repeated, and
the same comment is never posted twice.

1. When `outOfScopePath` is not empty, write `outOfScopeRecord` to that path in `repository`
   (read an existing file before replacing it).
2. When `comment` is not empty, post it on the item as it is.
3. Set the labels: exactly one category label (that of `category`) and exactly one state label (that
   of `overrideState`). Remove every other category and state role label; leave other labels alone.
4. When `overrideState` is `wontfix`, close the item.

Then read the item back and return:

- `event`: `changesApplied`.
- `stateRole`, `categoryRole`: the canonical state role and category role whose labels it carries now
  (`""` when it carries none; when it carries several, the confirmed one).
- `extraRoles`: every other canonical state or category role still on it, an empty list when none.
- `closed`: whether it is closed.
- `commentUrl`: the posted comment's address, when there is a comment.
- `recordPath`: `outOfScopePath` as written, when there is a record.

Report what the tracker shows, also when a step failed.
