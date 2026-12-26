Read the variables `requestMode`, `request` and `config` with `read_data`, then the tracker config. List the open items with the tracker CLI (`list --json`, naming the project with `-R`), and read an item (`view <n> --json`) when the list does not show what you need. Change nothing on the tracker.

For `requestMode` `attention`, three buckets:
1. `## Unlabeled`: items never triaged (no role label at all).
2. `## needs-triage`: items with the needs-triage label.
3. `## needs-info with reporter activity`: items with the needs-info label where the reporter commented after the last triage notes.

When the config puts external PRs in scope, include external PRs in these buckets (the config says who counts as external: a collaborator's PR is not triage work) and tag each line `[PR]` or `[issue]`; otherwise list issues only, without tags.

For `requestMode` `ready`, one bucket: `## ready-for-agent`, the items with that label.

Write `list.md`: each bucket a heading with its count, then one line per item, oldest first:

```
## <bucket> (<count>)

- [PR|issue] #<number> (<created YYYY-MM-DD>) <one-line summary>
```

(an empty bucket keeps its heading with `(0)`).

Return the variables `items`: a JSON array of every `#<number>` in `list.md`, and `prsInScope`: `true` or `false`, as the config says.
