Query the tracker `repo` with the `gh` command line tool, naming the repository in every command
(`gh issue list -R <repo> --state open --limit 200 --json number,title,labels,author,createdAt,comments`).
Change nothing on the tracker. `labels` gives the tracker's label string for each canonical role.

First read `issue-tracker.md` in the folder `docs`: it says whether external pull requests are triaged too,
and who counts as external. When they are, list the open pull requests as well (`gh pr list -R <repo> …`)
and keep only the external ones.

When `mode` is `attention`, keep the open items of three buckets:

1. `unlabeled`: carries no state role;
2. `needs-triage`: carries that role;
3. `needs-info`: carries that role, and its reporter commented after the last comment holding `## Triage Notes`.
   Leave out the `needs-info` items whose reporter has not written since.

When `mode` is `query`, keep every open item in the state `askedState`, its bucket.

Return `items`, one object per item: `number`, `kind` (`issue` or `PR`), `bucket`, `created` (the creation date,
`YYYY-MM-DD`) and `summary` (one line saying what the item asks, in your words). Return an empty list when
nothing matches. Return `event`: `found`. When the tracker cannot be reached, stop and say so, returning nothing.
