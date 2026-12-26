Read the input variables with `read_data`, and the tracker doc at `trackerDoc` when it is given. Create one issue in the project `trackerProject` on the tracker `tracker`, for the ticket in `issueRequest`. Name the project in every command (`gh … -R <trackerProject>`, or its path in `gh api`).

When this step was sent back, or an open issue with exactly this title already exists that this step made, create nothing: go on with that issue from step 2.

1. Create it with the title `issueRequest.title`, the text of `issue.md` as its body, unchanged, and the label `issueRequest.label` when that is not empty (no other label).
2. When `nativeBlocking` is true, set each identifier in `issueRequest.blockedBy` as a native blocker of the new issue. When it is false, the body already lists them: add nothing.
3. When `issueRequest.parent` is not empty, make the new issue its sub-issue, with the tracker doc's operation. Where the tracker has no such operation, the body's `## Parent` section is the link.
4. Read the new issue back.

Do NOT close, edit, label or comment on the parent issue or any other issue.

Return the variable `record`, read from the new issue on the tracker, its links and its body:

- `id`: its identifier as the tracker writes it in text (`#14`).
- `labels`: its labels.
- `blockedBy`: the identifiers it is blocked by, from its native links when `nativeBlocking` is true, else from its body, written as in `issueRequest.blockedBy` (`[]` when none).
- `parent`: the identifier of its parent, written as in `issueRequest.parent`: from the sub-issue link; only where the tracker has no such operation, from its body's `## Parent` section (an empty string when there is none).

Return `event`: `created` when the issue is there; `refused` when the tracker did not take it, creating nothing else.
