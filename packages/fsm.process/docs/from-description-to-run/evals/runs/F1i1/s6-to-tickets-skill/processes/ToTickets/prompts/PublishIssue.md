The user approved `tickets`; `issues` lists those already published, as `{ n, ref }`. Publish exactly
one: the ticket whose `n` is one more than the number of entries in `issues`. Its blockers are then
all published.

Follow the tracker's `doc`. First search the tracker: if an earlier attempt of this run already
created the issue for this ticket, finish its links and return it instead of creating a second one.

The issue has the ticket's title and this body:

```
## Parent

<sourceIssue; omit the section when it is empty>

## What to build

<build>

## Acceptance criteria

- [ ] <criterion>

## Blocked by

<a reference to each blocking ticket's issue, or "None (can start immediately)">
```

Set the blocking edges with the tracker's native blocking relationship where it has one, and then
omit "Blocked by". When `sourceIssue` is not empty, make the issue its sub-issue. Apply the
`readyLabel` triage label (the tracker's label for it, see `triageLabels`) unless the user
instructed otherwise.

Do not close or modify any parent issue (adding your issue as its sub-issue is the only link to it).

Return `issue`: `{ n, ref }`, `ref` being the new issue's identifier, and `event`:
`issuePublished` when tickets remain after this one, `published` when this was the last.
