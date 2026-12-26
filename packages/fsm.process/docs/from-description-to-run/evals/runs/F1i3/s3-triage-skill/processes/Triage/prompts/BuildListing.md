List the issues the maintainer asked about. Query the tracker of the `tracker` parameter
(`repo`, with its CLI) and only read: change nothing on it. The `labels` parameter gives the
tracker's label string for each canonical role. The `view` variable says which list to build.

When `view` is `attention`, return these three lists and omit `inState`:

1. `unlabeled`: never triaged.
2. `needsTriage`: items in `needs-triage`, evaluation in progress.
3. `needsInfo`: only the `needs-info` items with reporter activity since the last triage notes.

When `view` is a state role, return `inState`, every item carrying that role (closed items too for
`wontfix`), and omit the other three.

When `tracker.pullRequests` is true, include pull requests of external authors only
(`tracker.external` says who counts as external) and set `kind` to `pr` for them. When it is
false, list issues only.

In each list put the oldest item first and give each item its `number`, `kind` and a one-line
`summary`. Say in the summary when an item carries conflicting state roles. A list with no item is
returned empty (`[]`), not omitted.

Claim `listingBuilt`.
