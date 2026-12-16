The issue tracker is the folder in the `tracker` variable; use its command line, `node <tracker>/tracker.mjs help` (`config`, `list`, `show`). The `labels` variable maps each canonical role to the label string the tracker uses. Read the tracker config first: it says whether external pull requests are in scope and who counts as a collaborator.

When `mode` is `attention`, list three buckets, oldest first:

1. Unlabeled: open items with no label at all (never triaged).
2. needs-triage: open items carrying the needs-triage label.
3. needs-info with reporter activity since the last triage notes: open items carrying the needs-info label whose author commented after the last comment holding `## Triage Notes`.

When pull requests are in scope, include external pull requests (author not a collaborator) and leave out collaborators' pull requests. When `mode` is `ready`, list one bucket instead: open items carrying the ready-for-agent label.

Write `buckets.md` in exactly this shape (one `##` heading per bucket with its count, one line per item):

```
## Unlabeled (2)

- #41 [issue] Date picker shows the previous day (opened 2026-11-02)
- #47 [PR] Fix date picker off-by-one (opened 2026-11-08)

## needs-triage (0)

- none

## needs-info with reporter activity (1)

- #53 [issue] Report totals are wrong for refunds (opened 2026-10-20)
```

(for `ready`, the one heading is `## ready-for-agent (n)`). Return the variable `candidates`: the listed items' numbers, a JSON array of integers. Change nothing on the tracker. If the tracker folder is missing or unreadable, write nothing.
