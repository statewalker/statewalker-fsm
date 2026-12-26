Read the document at `trackerConfig`: it says which tracker the project uses, how to query it, whether external pull requests are a request surface, and who counts as external. `labels` maps each triage role to the label the tracker uses. Name the tracker's repository in every command. Change nothing.

Query the open items for three buckets:

- `unlabeled`: never triaged; none of the state roles' labels is on it.
- `needs-triage`: it carries the needs-triage label.
- `needs-info-replied`: it carries the needs-info label, and its reporter commented or edited it after the last triage notes (the last comment with the heading `## Triage Notes`). Leave out needs-info items still waiting.

When the tracker config puts pull requests in scope, include external pull requests in the same buckets, and only external ones: a collaborator's pull request is not triage work. When it does not, list issues only.

Return the variable `items`: a list of `{ ref, kind, bucket, createdAt, summary }`: `ref` as `#<number>`, `kind` `issue` or `pr`, `bucket` as named above, `createdAt` the ISO date it was opened, `summary` one line on what it asks for. Return `prsInScope`: true or false.

Return `event`: `surveyed`, or `nothingWaiting` with `items` `[]` when all three buckets are empty.
