Read the variables `tracker` and `labels` with `read_data`. `tracker` is the issue tracker's command-line client (run `<tracker> help`); `labels` maps canonical roles to the tracker's label strings.

Run `<tracker> config`: when `prs` is true, external pull requests are in scope; authors listed in `collaborators` are not external, so their PRs are not triage work. List the open items with `<tracker> list` and read each candidate with `<tracker> view <n>`.

Write `attention.md` with exactly these three sections, each item oldest first (by creation date), each section's heading followed by its count:

```
## Unlabeled (<count>)
- #<n> [issue|PR] <one-line summary>

## needs-triage (<count>)
- ...

## needs-info with reporter activity (<count>)
- ...
```

- Unlabeled: items with no labels at all.
- needs-triage: items labelled with the `needs-triage` label string.
- needs-info with reporter activity: items labelled `needs-info` whose author commented after the last comment holding `## Triage Notes`.

Tag each line `[PR]` or `[issue]` only when PRs are in scope. A section with no items says `(0)` and has no lines.

Return the variable `items`: a JSON list of `{ "number": <n>, "kind": "issue" or "pr", "bucket": "unlabeled", "needs-triage" or "needs-info", "title": "<title>" }`, one per line of `attention.md` (an empty list when nothing needs attention).

Change nothing on the tracker.
