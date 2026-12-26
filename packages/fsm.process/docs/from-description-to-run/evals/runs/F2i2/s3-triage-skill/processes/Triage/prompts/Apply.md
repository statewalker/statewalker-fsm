Apply the maintainer's decision to the item `itemRef` (an `itemType`) of the tracker `tracker`. Name the repository in every command (`gh … -R <tracker>`); `trackerConfig` says how the tracker is reached. Do only what is listed here.

On the first visit, in this order:

1. When `out-of-scope.md` exists: store it in the codebase at `repo`, at the `.out-of-scope/` path that `comment.md` links.
2. When `withComment` is true: post `comment.md` as a comment, unchanged, once.
3. Labels: the item ends with exactly two role labels, the one of the category `category` and the one of the state `target` (`labels` gives the label strings). Add these two and remove those of the other roles. Leave labels that are no role alone.
4. When `target` is `wontfix`: close the item. Otherwise leave it open.

On a later visit do not repeat a step that is done: read the item again, do a step only when the tracker shows it is missing, and correct the record.

Then read the item again and return through `submit_outputs` what the tracker shows:

- `rolesNow`: the canonical roles it carries now (`needs-info`, not the label string).
- `commentUrl`: the URL of the comment you posted, or an empty string.
- `closed`: whether it is closed.
- `kbStored`: the path of the file stored in step 1, or an empty string.
- `event`: `applied`.

If the tracker refuses a step, submit nothing and say which steps were done.
