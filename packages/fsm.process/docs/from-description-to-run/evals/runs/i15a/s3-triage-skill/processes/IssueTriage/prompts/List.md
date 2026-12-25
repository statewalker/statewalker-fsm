Query the tracker (the folder in the `tracker` variable: `config.json`, `items/<number>.json`; read only) and present what needs the maintainer's attention, in three buckets, each oldest first (by `createdAt`):

1. **Unlabeled**: items carrying none of the triage labels (the `labels` variable maps each canonical role to the tracker's label string), never triaged.
2. **needs-triage**: items carrying the needs-triage label.
3. **needs-info with reporter activity since the last triage notes**: items carrying the needs-info label where the author (the reporter) commented after the latest comment holding `## Triage Notes`.

When `config.json` says PRs are in scope, include external pull requests in these buckets (who counts as external is in `config.json`): a collaborator's PR is not triage work and is left out. Then tag every item line `[PR]` or `[issue]`.

Write `attention.md` exactly in this shape (n is the number of lines under the heading; a bucket with no item keeps its heading with `(0)`):

```
## Unlabeled (n)
- [issue] #<number> <one-line summary>
## needs-triage (n)
- …
## needs-info with reporter activity (n)
- …
```

Return the variable `candidates`: an array with one object per listed line, `{ "number": <integer>, "kind": "issue" | "pr", "bucket": "unlabeled" | "needs-triage" | "needs-info", "labels": [<the item's labels>], "title": "<its title>" }`.
