Publish the approved `tickets` to the issue tracker `tracker.kind`, in the project `tracker.project`: one issue per ticket, one after another in the order of `number` (blockers first), so each issue can reference the real identifiers of its blockers. Read the variables with `read_data`. The tracker's operations are in its tracker doc (`tracker.doc`, a path in the folder `repository`). Name the project in every command (GitHub: `gh … -R <project>`). Publish exactly these tickets, with their approved content.

**Before the first issue**
- Find out how blocking edges are set: `tracker.nativeBlocking` says whether the tracker has a native blocking relationship; when it does not say, the tracker doc does.
- The label is `labelInstruction` when that variable is given (an empty one means no label), else the value of `ready-for-agent` in `triageLabels`.
- Look for issues an earlier visit already created (`publication`, and issues in the tracker with a ticket's title and text). Complete those; never create a ticket twice.

**Each issue** has the ticket's title and this body:

```
## Parent

<a reference to sourceIssue; omit this section when sourceIssue is empty>

## What to build

<delivers>

## Acceptance criteria

- [ ] <acceptance criterion>

## Blocked by

- <a reference to each blocking issue, or "None (can start immediately)">
```

- With a native blocking relationship: set each blocker natively and omit the section `## Blocked by`. Without one: keep the section. Never both.
- Apply the label.
- When `sourceIssue` is not empty, make the issue its sub-issue. Do NOT otherwise touch the parent: never close it or change its title, body, labels or state.
- Add no file paths or code snippets of your own; keep a prototype's snippet that `delivers` holds.

Stop at the first ticket that cannot be completed; leave the issues already created as they are, closing and deleting none.

Return:
- the variable `publication`: one entry per ticket of `tickets`, published or not:
  `{ "number", "title", "published", "location", "edges", "label", "subIssue" }`. `published` is true only when the issue exists with its label, its edges and, if there is a parent, its sub-issue link. `location` is the issue's identifier (`#21`), empty when no issue exists; `edges` is `"native"` or `"text"`, the way this tracker's edges are set, also for a ticket without blockers, and empty when no issue exists; `label` is the label applied, empty for none; `subIssue` says whether it is a sub-issue of the source issue;
- the event `published` when every ticket is published, else `publishingStopped` with the variable `stopReason`: one sentence saying why.
