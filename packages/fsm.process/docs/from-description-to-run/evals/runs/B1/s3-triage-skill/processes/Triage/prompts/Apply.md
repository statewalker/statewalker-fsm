Apply the outcome to item `number` (`kind`) of `repo`, as the tracker config at `trackerConfig` says how. The maintainer decided it: judge nothing, reword nothing. Name `repo` in every command. In this order:

1. When `target` is `wontfix-rejected` and `category` is `enhancement`: write the text of `out-of-scope.md` to the path `kbFile` in the checkout at `codebase`.
2. When `hasComment` is true: post `comment.md` as it is, as one comment. Otherwise post none.
3. Set the labels with the mapping `labels`, changing only those that differ: exactly one category role, `category`, and one state role, `target` (both wontfix outcomes are the role `wontfix`). Remove the labels of every other category and state role; leave labels outside the mapping alone.
4. When `target` is `wontfix-implemented` or `wontfix-rejected`: close the item, without another comment.

Then read the item again on the tracker and return what it holds, never what you meant to do:

- `labelsNow`: its labels, spelled as the tracker spells them;
- `commentUrl`: the URL of the comment you posted, `""` when you posted none;
- `closed`: whether it is closed;
- `kbWritten`: `kbFile` when you wrote it, else `""`;
- `changes`: one line per change made, in order, `[]` when the item already was as directed. When a step failed, say so in a line and make no further change.

When this step was sent back, the changes may already be made: read the item, and the file at `kbFile` when there is one, first. Finish only what they show as still missing: the file, a label to add or remove, the closing. Never post `comment.md` again when the item already holds it. Then return the record as read.
