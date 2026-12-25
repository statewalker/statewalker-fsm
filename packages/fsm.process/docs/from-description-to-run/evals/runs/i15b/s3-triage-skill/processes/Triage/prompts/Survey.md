Query the project's issue tracker and show the maintainer what needs their attention.

The tracker is reached with the `tracker` command: `tracker <tracker> list [--label <label>]` prints open items as JSON, `tracker <tracker> view <n>` one item with its comments, `tracker <tracker> config` who counts as external (an author whose `authorAssociation` is not in `internalAssociations`). `<tracker>` is the `tracker` variable. Labels in the tracker are the strings in the `labels` variable (canonical role name → label string). If the tracker cannot be read, write nothing.

Three buckets, each oldest first (by creation date):
1. Unlabeled: open items carrying no state role label: never triaged.
2. needs-triage: items carrying the `needs-triage` label.
3. needs-info with reporter activity since the last triage notes: items carrying the `needs-info` label whose author commented after the last comment holding `## Triage Notes`.

Issues are always in scope. When `prsInScope` is true, include PRs from external authors only (never a collaborator's in-flight PR) and tag every line `[PR]` or `[issue]`; when false, leave PRs out and add no tags.

Write `attention.md` in exactly this shape (one section per bucket, in this order, even when empty):

```
# Needs attention

## Unlabeled

Count: <n>

- #<number> [issue] <one-line summary>

## needs-triage

Count: <n>

## needs-info with reporter activity

Count: <n>
```

Return the variable `candidates`: a JSON array of the listed item numbers as strings of digits, in the order listed.

When done, `attention.md` and `candidates` exist.
