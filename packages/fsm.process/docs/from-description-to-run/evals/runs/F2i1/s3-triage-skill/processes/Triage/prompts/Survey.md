Read the issue-tracker config at the path in `trackerConfig`, then query the tracker as it says. Labels are the tracker's own strings: map them to the roles with `labels`. Change nothing.

When `view` is `attention`, list three buckets, each oldest first by creation date:

1. **Unlabeled** (`bucket` `unlabeled`): open items never triaged, carrying no state role.
2. **needs-triage** (`needs-triage`): evaluation in progress.
3. **needs-info with reporter activity** (`needs-info`): items in `needs-info` whose reporter was active since the last triage notes.

When `prsInScope` is true, include external pull requests, only external ones as the config defines them, and tag each line `[PR]` or `[issue]`. When it is false, list issues only.

Write `listing.md` with one line per item: its reference, the tag, a one-line summary, its date. Use exactly these headings, all three, with the bucket's count on the line below each, also when it is 0:

```
## Unlabeled
## needs-triage
## needs-info with reporter activity
```

When `view` is a state role, list the open items in that state instead, oldest first, with their count, and `bucket` that role.

Return:

- `items`: the same entries in the same order, each `{ "bucket", "ref": "#42", "kind": "issue" or "pr", "summary", "created": "YYYY-MM-DD" }`; an empty list when there are none.
- `event`: `waiting` when `view` is `attention` and there are items; `listed` otherwise.
