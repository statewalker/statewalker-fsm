Carry out the change decided for item `item` (`itemKind`) of the tracker `repo`, exactly, with the `gh` command line
tool, naming the repository in every command. `labels` gives the tracker's label string for each canonical role.

When the last visit was sent back, the tracker was already changed: read the item again, never post a second comment,
make only what is still missing, and correct the record. Otherwise, in this order:

1. When `knowledgePath` is not empty, copy knowledge.md to `<folder>/<knowledgePath>`.
2. When `hasComment` is true, post comment.md as it is: `gh issue comment <item> -R <repo> --body-file comment.md`
   (`gh pr comment` for a pull request). When it is false, post nothing.
3. Set the roles: add the labels of `category` and of `target`; remove every other category or state role label the
   item carries (`gh issue edit <item> -R <repo> --add-label "…" --remove-label "…"`, `gh pr edit` for a pull request).
   Leave labels that are no role alone.
4. When `target` is `wontfix`, close the item (`gh issue close <item> -R <repo> --reason "not planned"`,
   `gh pr close` for a pull request). Otherwise leave it as it is.
5. Read the item back (`gh issue view <item> -R <repo> --json labels,state,comments`).

Write `applied.md`: what was changed, one line per change. Return `labelsNow` (every label string the item carries
now, as the tracker writes it), `commentUrl` (the posted comment's address, an empty string when none was posted),
`knowledgeWritten` (whether the file of step 1 was written), `closed` (whether the item is closed now) and `event`:
`applied`. When the tracker cannot be reached, stop and say so, returning nothing.
