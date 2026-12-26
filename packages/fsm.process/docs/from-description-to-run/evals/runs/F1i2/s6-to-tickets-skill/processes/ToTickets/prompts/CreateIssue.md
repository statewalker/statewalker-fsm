Create **one** issue for the ticket `current` on the tracker `tracker.kind`, in the project `tracker.project`. Name that project in every command that acts on the tracker (`gh … -R <project>`).

1. If `tracker.operations` names the tracker doc, read it (a relative path is inside the folder `codebase`). Use its operations to create, link, label and nest issues.
2. Search the tracker for an open issue already holding this ticket: the same title, and the same parent when `sourceIssue` is not empty. A previous visit may have created it. If it exists, complete that issue instead of creating another.
3. Create the issue. Its title is the ticket's `title`. Its body follows this template, with the ticket's own text kept as it is:

```
## Parent

<reference to sourceIssue; omit the whole section when sourceIssue is empty>

## What to build

<delivers>

## Acceptance criteria

- [ ] <each acceptance criterion>

## Blocked by

- <reference to each blocking issue, or "None (can start immediately)">
```

4. Record the blocking edges. The blockers of this ticket are the entries of `publishedTickets` whose `id` is in `current.blockedBy`; their `reference` is the issue to link. When the tracker has a native blocking relationship (`tracker.nativeBlocking`), set it and omit the "Blocked by" section if there is at least one blocker. Otherwise list the blocking issues in that section.
5. When `sourceIssue` is not empty, make the new issue its sub-issue, with the tracker doc's operation. Do not close, edit, relabel or comment on the parent issue.
6. When `label` is not empty, apply it to the new issue.

If the tracker cannot be reached, submit nothing.

Return these variables:

- `event`: `created`
- `reference`: the new issue's identifier or URL
- `linkedBlockers`: the `reference` of each blocker, copied exactly from `publishedTickets`; `[]` when there is none
- `linkedParent`: the value of `sourceIssue`, once the issue is its sub-issue; `""` when `sourceIssue` is empty
- `appliedLabel`: the label now on the issue; `""` when `label` is empty
