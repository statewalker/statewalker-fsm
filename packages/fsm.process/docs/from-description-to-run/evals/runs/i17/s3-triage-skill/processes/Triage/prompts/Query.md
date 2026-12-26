Read `mode`, `tracker`, `labels`, `prsInScope` and `collaborators` with `read_data`. `labels` maps each canonical role to the tracker's label string; use the label strings when reading the tracker.

List open items with the tracker's CLI, always naming the repository: `gh issue list -R <tracker> --state open --json number,title,labels,author,createdAt,updatedAt,comments --limit 200`. When `prsInScope` is true, also `gh pr list -R <tracker> --state open --json number,title,labels,author,createdAt,updatedAt,comments --limit 200`, and keep only external PRs: those whose author is not in `collaborators`.

For `mode` `attention`, the buckets are, in this order:

1. `Unlabeled`: items carrying no state role label (never triaged).
2. `needs-triage`: items carrying the needs-triage label.
3. `needs-info with reporter activity`: items carrying the needs-info label whose author commented after the last comment holding `## Triage Notes`.

For `mode` `ready`, the one bucket is `ready-for-agent`: items carrying that label.

Write `buckets.md`: per bucket a heading `## <bucket> (<count>)`, then one line per item, oldest first by creation date:

```
- #<number> [issue] <title>: <one-line summary>
```

The `[issue]` or `[PR]` tag only when `prsInScope` is true; otherwise `- #<number> <title>: <summary>`. A bucket with no items keeps its heading with `(0)`. Nothing else under the headings.

Return the variable `candidates`: the listed numbers in the order shown, as a JSON array of numbers. If the tracker cannot be read, write nothing.
