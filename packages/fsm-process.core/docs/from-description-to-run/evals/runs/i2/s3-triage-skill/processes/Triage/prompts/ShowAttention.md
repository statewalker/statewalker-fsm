Query `tracker` (e.g. with `gh`) for open items in three buckets, each oldest first:

1. **Unlabeled**: no state role at all (never triaged).
2. **`needs-triage`**: evaluation in progress.
3. **`needs-info` with reporter activity since the last triage notes**: the reporter commented after the last comment starting with the triage disclaimer.

When `prsInScope` is true, include *external* PRs (the tracker config defines who is external; a collaborator's in-flight PR is not triage work) and tag each line `[PR]` or `[issue]`.

Write `attention.md`: a heading per bucket with its count, then one line per item: number, tag, age, one-line summary. Set `attentionCount` to the total.
