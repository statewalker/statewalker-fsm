Read the issue-tracker config at the path in `trackerConfig`, then apply the outcome to the item in `item` as it says, in this order:

1. When `kbPath` is not empty, write the text of `out-of-scope.md` at `kbPath` in the repository at the path in `repo`.
2. When `comment.md` is there, post it as a comment, word for word.
3. Leave the item with exactly one category label and one state label: the labels `labels` gives for `category` and `targetState`. Remove the labels of every other role; keep labels that are no role.
4. For `wontfix`, close the item. For another state, leave it open, and reopen it when it was closed.

Then read the item again and return what the tracker shows:

- `event`: `applied`.
- `categoryNow` and `stateNow`: the category role and the state role its labels map to now, as canonical names; `none` or `several` when it is not exactly one.
- `commentPosted`: whether `comment.md` was posted; `false` when there was none.
- `closedNow`: whether the item is closed.
- `kbWritten`: whether the entry was written at `kbPath`; `false` when there was none.

When the previous visit ended with a record that did not match, read the item again and correct the record only: post nothing a second time.

When the config or the item cannot be read, change nothing and say so instead of returning the variables.
