Query the issue tracker of `repo` with the `gh` command line, always naming the repository (`gh issue list -R <repo> --state open --limit 200 --json number,title,body,author,labels,createdAt,comments`). Only read: change nothing.

`labels` maps each canonical role to the label string the tracker uses. Collect the open items of three buckets, by the state roles they carry:

1. `unlabeled`: never triaged, no state role at all.
2. `needs-triage`: the needs-triage role.
3. `needs-info`: the needs-info role, and only when the reporter (the item's author) commented after the last triage notes (the latest comment holding "## Triage Notes").

An item with several state roles belongs to none of these buckets, except `needs-triage` when that is one of them.

When `prsInScope` is true, collect pull requests too (`gh pr list -R <repo> … --json number,title,body,author,labels,createdAt,comments,isCrossRepository`), but only the external ones, as `externalRule` defines them. When it is false, collect no pull request.

Return `items`, one entry per item: `number`, `kind` (`issue` or `pr`), `bucket`, `createdAt` as the tracker gives it, `summary` (one line saying what it asks), `external` (for a pull request, whether it is external; for an issue, true), `reporterActivity` (whether the reporter wrote since the last triage notes; false without notes). Return an empty list when nothing qualifies. Return `event`: `collected`.

If `gh` cannot reach the repository, do not invent items: stop and say so.
