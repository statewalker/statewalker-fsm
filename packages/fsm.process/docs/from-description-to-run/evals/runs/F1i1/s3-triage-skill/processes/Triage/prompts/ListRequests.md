Query the issue tracker as the `tracker` variable says. `roleLabels` gives the tracker's label
for each canonical role. Only read: change nothing on the tracker.

When `listState` is empty, collect what needs the maintainer's attention, in three buckets:

1. `unlabeled`: never triaged (open, with no state role label).
2. `needs-triage`: evaluation in progress.
3. `needs-info`: only those where the reporter has been active since the last triage notes.

Otherwise collect the requests in the `listState` state; that is the `bucket` of each. For
`wontfix`, include the closed ones.

When `includePullRequests` is true, include pull requests too, but only **external** ones, as
`tracker.externalAuthors` defines: a collaborator's in-flight PR is not triage work. When it is
false, list no pull request.

Return `listed`, one entry per request: `number`, `kind` (`issue` or `pr`), `title`, `summary`
(one line saying what it asks), `bucket`, and `created`, its creation time in UTC as
`YYYY-MM-DDTHH:MM:SSZ` (the list is sorted on it). Return an empty list when nothing matches.
Return `event`: `listed`.
