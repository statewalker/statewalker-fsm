Read the variables with `read_data`. Read the file `trackerConfig` names: it says which tracker and command-line tool to use and how. Use only that tool, always for the tracker of `repository`, never one it finds by itself. `labelMapping` gives the tracker's label string for each canonical role; report roles by their canonical names, never by the label strings. If the config, the tracker or the item cannot be reached, invent nothing: write no output and stop.

Query the tracker's open items and build the buckets:

- `listRole` empty: three buckets, in this order: `unlabeled` (no state role: never triaged), `needs-triage` (evaluation in progress), `needs-info` (only items whose reporter was active since the last triage notes).
- `listRole` set: one bucket, the items carrying that role.

When the config makes external PRs a request surface, `prsInScope` is true: include external PRs, as the config defines external, and leave collaborators' PRs out. Otherwise `prsInScope` is false: issues only.

Write `attention.md`: per bucket a heading with its name and count, then its items oldest first, one line each: number and a one-line summary. When `prsInScope` is true, each line starts with `[PR]` or `[issue]`; put no list marker before the tag.

Change nothing on the tracker, no label included.

Return `prsInScope`; `buckets`, each with its `role`, `count` and `items` (`number`; `type` `issue` or `pr`; `external`, whether its author is external; `createdAt` in ISO 8601 UTC; `position` from 1, oldest first; `line`, copied as it stands in `attention.md`), an empty bucket with count 0 and no items; and `event`: `itemsListed` when a bucket holds an item, `nothingListed` when all are empty.

If `## How the previous visit ended` gives a reason, change only what it names and keep the rest; read a file before you rewrite it.

Done when `attention.md` shows each bucket's count and its items oldest first, one line each, `buckets` says the same, and the tracker is unchanged.
