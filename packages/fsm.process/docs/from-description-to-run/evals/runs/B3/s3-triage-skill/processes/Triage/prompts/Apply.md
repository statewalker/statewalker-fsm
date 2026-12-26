Apply the outcome to number `item` on `repo`. The maintainer has decided: do exactly this and nothing
more. Name the repository in every command (`gh … -R <repo>`).

First read the item as it is now. If a comment with the text of comment.md is there already, or a
label is already right, that part is done: do not do it twice.

Then, in this order:

1. Only when `target` is `wontfix`, `whyClosed` is `rejected` and `category` is `enhancement`: write
   the text of `out-of-scope.md` unchanged to the file `kbPath` in the project at `project`.
   Otherwise write nothing to `.out-of-scope/`.
2. When `withComment` is true: post `comment.md` unchanged as a comment (`--body-file comment.md`).
3. Set the roles. `labels` maps each canonical role to the tracker's label. The item must carry the
   labels of `category` and `target`, and the label of no other category or state role. Leave labels
   that stand for no role alone.
4. When `target` is `wontfix`: close the item.

Read the item once more and return what the tracker now shows: `itemLabels`, all its labels;
`commentUrl`, the address of the comment you posted, or an empty string; `itemState`, `open` or
`closed`; `savedEntry`, the value of `kbPath` when you wrote that file, or an empty string; and
`event`, `applied`.

When you are sent back, the reason says what is missing: read the item again, repair only that, and
never post a second comment.
