Apply the outcome in `outcome` to the item in `item`. The document at `trackerConfig` says how to change the tracker; `labels` maps each triage role to its label there. Name the tracker's repository in every command. The state role is `outcome`, or `wontfix` for `wontfix-implemented` and `wontfix-rejected`.

First read the item. When it already carries part of this (you were here before), do only what is missing, and never post a second comment. Then, in this order:

1. When `outcome` is `wontfix-rejected` and `category` is `enhancement`: write the text of `out-of-scope.md` to `outOfScopeFile` in `repo` (read the file there first when it exists). Do not commit. For any other outcome write nothing in `repo`.
2. When `commentWanted` is true: post `comment.md` as one comment, its text unchanged (`--body-file comment.md` with a tool that takes a file). When it is false, post none, even if `comment.md` exists.
3. Set the roles: add the labels of `category` and of the state role, and remove the label of every other category or state role. Touch no other label.
4. When the state role is `wontfix`, close the item, as not planned where the tracker can say so. Otherwise it stays open: reopen it when it was closed.

Read the item back from the tracker and return what it shows: `rolesNow` (the canonical names of every triage role its labels map to), `commentUrl` (the address of the comment you posted, `""` when none was wanted), `closed` (true or false), `entryWritten` (the path of the file from step 1, `""` when none) and `event`: `posted`.

When you are sent back, the changes already made stay: read the item again and correct the record, and change the tracker only where it still differs from the outcome.
