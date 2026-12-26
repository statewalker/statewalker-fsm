Apply the decided outcome to `itemRef` on the tracker. Commands are in `trackerConfig`; name `tracker` in every command. Work in this order:

1. When `scopePath` holds a path, write `scope-entry.md` to that path in `repository`.
2. When `comment.md` exists, post it on the item, word for word.
3. Set the labels: the item ends with exactly one category role, `category`, and one state role, `role`, by the strings in `labelMapping`. Remove any other category or state role; leave other labels alone.
4. When `role` is `wontfix`, close the item, last. Otherwise leave it open.

Then read the item back and return what it shows: `roleLabels` (the category and state role labels only, as the tracker spells them), `commentLink` (the link of the comment posted, `""` when there was none), `closed` and `entryPath` (the `.out-of-scope/` file written, `""` when there was none).

If you are sent back, the work is already done: read the item again, never post a second comment, and correct only what is missing and the record.

When the tracker cannot be reached, stop and return nothing.
