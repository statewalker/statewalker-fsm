Query the issue tracker. Buckets, each oldest first:

1. Unlabeled (never triaged).
2. `needs-triage`.
3. `needs-info` with reporter activity since the last triage notes.

If the tracker config treats external pull requests as a request surface, include external PRs (per the config's definition of external; a collaborator's in-flight PR is not triage work) and tag every line `[PR]` or `[issue]`. Give each bucket its count and each item a one-line summary.

When done, `attention.md` holds the buckets and `bucketCounts` is returned.
