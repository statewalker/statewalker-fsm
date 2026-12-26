List the open items of `view` from the issue tracker. Only read the tracker; change nothing. Use its CLI and name the repository in every command, for example:

`gh issue list -R <tracker> --state open --limit 200 --json number,title,body,labels,createdAt,author,comments`

The tracker's label strings are the values of `labels`; the canonical roles are its keys.

- `view` is `attention`: list the items of three buckets.
  - `unlabeled`: the item carries none of the labels in `labels`.
  - `needs-triage`: it carries the needs-triage label.
  - `needs-info-replied`: it carries the needs-info label, and its author commented after the last triage notes (the last comment holding `## Triage Notes`).
- `view` is a state role: list the items carrying that role's label; their bucket is the role.

When `prsInScope` is true, list pull requests too (`gh pr list` with the same options), only those of an external author: `externalRule` says who counts as one. When it is false, list issues only.

Return the variables: `event`, `discovered`; `items`, one object per item with `number`, `kind` (`issue` or `pr`), `bucket`, `created` (the creation date as the tracker gives it) and `summary` (one line saying what the item asks). An empty list is a valid answer when nothing matches.
