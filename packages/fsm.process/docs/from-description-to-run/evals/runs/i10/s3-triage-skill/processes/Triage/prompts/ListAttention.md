The issue tracker is reached with `node <tracker>/tracker.mjs` (`<tracker>` is the `tracker`
variable): `config` shows the tracker config, `list` lists open items (`--label <label>`,
`--unlabeled`), `show <n>` shows one item with its comments. `labels` maps each canonical role to
the tracker's label string (`role=label` per line).

Write `attention.md` with exactly these three sections, in this order, each oldest first:

```
## Unlabeled (<count>)
## needs-triage (<count>)
## needs-info with reporter activity (<count>)
```

1. **Unlabeled**: open items with no state role (never triaged).
2. **needs-triage**: evaluation in progress.
3. **needs-info with reporter activity since the last triage notes**: the reporter commented after
   the last comment that holds `## Triage Notes`.

When the config says pull requests are in scope, include external pull requests (authors the config
does not list as collaborators) and tag every line `[PR]` or `[issue]`; never list a collaborator's
pull request. Each line: `- [issue] #<n> <title> (<created>): <one-line summary>`.

If the tracker cannot be read, write nothing.
