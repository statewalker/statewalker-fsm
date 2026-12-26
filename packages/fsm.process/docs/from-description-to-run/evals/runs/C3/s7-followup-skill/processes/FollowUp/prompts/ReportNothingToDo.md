No issue is left to work: each one is in `setAside` with its reason.

Write `report.md` for the human:

```
# Nothing to do

- <owner/repo#n>: <reason>
```

One line per issue, from `setAside` only; with none, say that the request led to no issue. When `rootTicket` is not empty, post the same list on it as one comment starting with `Progress:` (`docs/agents/issue-tracker.md` in `rootRepo`, "Checkpoints") and return its link as `postedLink`; else return `""`. Add no label: nothing waits on the human. When you are sent back, read the ticket's comments for the link; never post twice.
