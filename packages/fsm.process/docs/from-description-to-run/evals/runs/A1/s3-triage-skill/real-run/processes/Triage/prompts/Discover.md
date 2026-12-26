Find the open items the variable `view` asks for in the tracker `repo`. Only read: change nothing.

1. Read the file named by `trackerConfig`: how the tracker is used, and which authors count as external.
2. Query with the `gh` CLI, naming the repository every time: `gh issue list -R <repo> --state open --limit 200 --json number,title,labels,author,createdAt`, and `gh issue view <number> -R <repo> --json body,comments,author` where you need the text. When `prsInScope` is true, query pull requests the same way with `gh pr list` and `gh pr view`, and keep only those of external authors. When it is false, leave pull requests out.
3. `labels` maps each canonical role to the tracker's own label. Sort the items:
   - `view` is `attention`: bucket `unlabeled` for an item with no category or state role, `needs-triage` for one with that role, `needs-info` for one with that role **and** a comment by its reporter after the last triage notes (a comment holding `## Triage Notes`). Leave every other item out, a needs-info item still waiting for its reporter included.
   - otherwise: the items carrying the role `view`, with that role as bucket.

Return `event`: `discovered`, and `items`: one object per item with `ref` (`#<number>`), `kind` (`issue` or `PR`), `bucket`, `created` (its creation date as the tracker gives it) `summary` (one line in your words: what it is about), and for a needs-info item `notesAt`, the date of its last triage notes, and `replyAt`, the date of its reporter's last comment, both as the tracker gives them (each empty when there is none, and for every other item). No item matches: an empty list.

If the tracker cannot be read, stop and say why without returning `items`.
