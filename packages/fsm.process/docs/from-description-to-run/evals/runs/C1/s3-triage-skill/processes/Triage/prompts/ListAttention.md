Reach the tracker at `tracker`, the way `trackerConfig.access` says. Labels there are the strings of `trackerConfig.labels`; translate them to the canonical role names. This only reads: change nothing.

Return `attention`, one entry per open item in these buckets, oldest first within each:

1. `unlabeled`: no state role, never triaged.
2. `needs-triage`: evaluation in progress.
3. `needs-info`: only when the reporter has been active since the last triage notes (the last comment
   holding "## Triage Notes").

When `trackerConfig.prsInScope` is true, include PRs, but only external ones, as
`trackerConfig.external` defines them: a collaborator's in-flight PR is not triage work. When it is
false, list no PR.

Each entry: `ref` (`#42`), `kind` (`issue` or `pr`), `bucket`, `opened` (ISO date) and `summary`, one
line. Return `event`: `itemsWaiting`, or `nothingWaiting` with an empty `attention`. If the tracker cannot be reached, submit nothing.
