The issue tracker is the folder named by `tracker`: `config.json` says whether pull requests are a request surface and who the collaborators are; `items/<n>.json` holds each issue or PR (kind, title, author, created, state, labels, body, comments, diff). `labels` maps each canonical role (`bug`, `enhancement`, `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`) to the label string the tracker uses.

Among the open items, build three buckets, each oldest first:

1. Unlabeled: no state role yet (never triaged).
2. Needs triage: state role `needs-triage`.
3. Needs info with reporter activity: state role `needs-info`, and the reporter (the item's author) commented after the last triage notes (a comment starting with the AI disclaimer and holding `## Triage Notes`).

When pull requests are in scope, include only external PRs (authors not among the collaborators) and tag every line `[PR]` or `[issue]`.

Write `attention.md` exactly in this shape (counts in the headings, one line per item with a one-line summary):

```
## Unlabeled (<n>)
- [issue] #41 (2026-11-02) <one-line summary>

## Needs triage (<n>)
- [PR] #47 (2026-11-10) <one-line summary>

## Needs info with reporter activity (<n>)
- [issue] #49 (2026-10-20) <one-line summary>
```

Set `candidates` to the array of the ids listed (digit strings), in the order shown. If the tracker folder does not exist or cannot be read, write nothing.
