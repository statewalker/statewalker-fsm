The issue tracker is the folder named by `tracker`: `config.json` says whether external pull requests are in scope (`prsInScope`) and who counts as a collaborator (`collaborators`); each item is `items/<n>.json` (`kind`: issue or pr, `title`, `author`, `created`, `labels`, `comments` with `author`, `date`, `body`). `labels` maps the canonical roles to the label strings the tracker uses. If the tracker folder is missing or unreadable, write nothing.

Present three buckets, each oldest first (by `created`), open items only:

1. **Unlabeled**: items with no triage label at all (never triaged).
2. **needs-triage**: items carrying the needs-triage label.
3. **needs-info with reporter activity**: items carrying the needs-info label whose reporter (the item's `author`) commented after the last comment holding `## Triage Notes`.

When PRs are in scope, include pull requests too, but only external ones (an author not in `collaborators`), and tag every line `[PR]` or `[issue]`.

Write `attention.md`, exactly these three sections, each heading followed by its count:

```
## Unlabeled (<count>)
- [issue] #<n> <title>: <one-line summary>
## needs-triage (<count>)
...
## needs-info (<count>)
...
```

Return `counts` as `{ "unlabeled": <n>, "needsTriage": <n>, "needsInfo": <n> }`.
