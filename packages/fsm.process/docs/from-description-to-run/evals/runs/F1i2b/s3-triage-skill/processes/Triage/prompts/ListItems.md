List the items the maintainer asked about. Only read the tracker: post, label and close nothing.

Reach the tracker the way `trackerConfig.access` says, naming the repository `trackerConfig.repo` in
every command (`gh … -R <repo>`). Map each label to its canonical role through `labels`.

When `askedState` is empty, collect three buckets:

1. `unlabeled`: open items carrying no state role (never triaged).
2. `needs-triage`: open items carrying that state.
3. `needs-info`: open items carrying that state whose reporter has replied or acted since the last
   triage notes. Leave out the others.

When `askedState` is set, collect only that bucket (`unlabeled`, or the items carrying that state).

PRs: include them only when `trackerConfig.prsInScope` is true, and then only external PRs, as
`trackerConfig.externalRule` defines who counts as external. A collaborator's PR is left out.

Return `event`: `listed`, and `attentionList`: one entry per item with `bucket`, `number`, `kind`
(`issue` or `pr`), `summary` (one line) and `createdAt` (the tracker's ISO 8601 UTC time). Order each
bucket by `createdAt`, oldest first. An empty list is a valid answer. When the tracker cannot be
reached, submit nothing.
