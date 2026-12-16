The issue tracker is the folder named by `tracker`; its `README.md` says how to query it, and its `config.json` says whether external pull requests are triaged and who counts as external. `labelMap` gives the tracker's label string for each canonical role (`needsTriage`, `needsInfo`, …).

List the open items in three buckets, each oldest first:

1. **Unlabeled**: items with no labels at all, never triaged.
2. **needs-triage**: items carrying the needs-triage label.
3. **needs-info with reporter activity**: items carrying the needs-info label where the reporter (the item's author) commented after the last comment holding triage notes (`## Triage Notes`).

When the config says pull requests are triaged, include external pull requests (authors who are not collaborators) and leave out collaborators' pull requests. Do not change anything on the tracker.

Write `attention.md` with exactly these three headings, each followed by its count in brackets, and one line per item: its number, `[PR]` or `[issue]`, a one-line summary and its creation date:

```
## Unlabeled (2)
- #1 [issue] Discount applied twice at checkout (2026-11-02)
## needs-triage (0)
## needs-info with reporter activity (0)
```

Return the variable `candidates`: every item number you listed, as an array of digit strings.

If the tracker folder does not exist or cannot be read, write nothing and stop.
