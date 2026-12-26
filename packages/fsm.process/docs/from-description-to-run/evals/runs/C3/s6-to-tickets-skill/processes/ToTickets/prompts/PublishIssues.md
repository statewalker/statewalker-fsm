Publish the approved `tickets` to the issue tracker `tracker.kind` at `tracker.location`: one issue per ticket, in ticket order (blockers first), so that each one's blocking edges name real identifiers. First read how to use the tracker in `tracker.doc` (a path in the code base at `codebase`), when given. Name the repository or project in every command (`gh … -R <tracker.location>`).

**Before the first issue**, learn without changing anything whether the platform has a native blocking relationship here (for GitHub, read `repos/<repo>/issues/<number>/dependencies/blocked_by` of an existing issue; with no issue to read, find out on the first ticket that has a blocker).

For each ticket:

1. Create the issue with its title and the body below. Apply the tracker's label for `ready-for-agent` (`labels["ready-for-agent"]`), unless `labelInstruction` says otherwise: then follow it.
2. Set its blocking edges as native links where the platform has them; otherwise list the blocking issues in its `## Blocked by`.
3. When `parentIssue` is not empty, make the issue its sub-issue, by the tracker's own operation.
4. Add its entry to the record.

```
## Parent

<the parent issue; leave this section out when parentIssue is empty>

## What to build

<the end-to-end behaviour this ticket makes work, from the user's perspective, not layer by layer>

## Acceptance criteria

- [ ] <each criterion>

## Blocked by

- <each blocking issue, or "None (can start immediately)"; leave this section out when the blockers are native links>
```

**Do NOT close or modify any parent issue**: apart from the sub-issue link, its title, body, labels, comments and state stay as they are.

Publish what was approved, adding nothing. Avoid specific file paths and code snippets, except a prototype's snippet the ticket already holds.

**The record.** Write `published.json` with `[]` before the first issue, and again after each issue, so that it is true at any moment: a JSON list, in ticket order, of

```
{ "number": 1, "title": "…", "ref": "#13", "blockedBy": ["<the ref of each blocker>"], "edges": "native", "label": "<the label applied, or an empty string>", "parent": "<parentIssue exactly as given>" }
```

`edges` is `native`, `text`, or `none` for a ticket without blockers.

Return the variable `event`: `published` when every ticket is published. When one cannot be, stop there: leave the rest, delete and retry nothing, and return `publishingStopped` with `stopped`, one sentence saying what stopped it.

When you are sent back, the issues already exist: create none again. Look at what the tracker holds, add a missing link or label to an issue of this run if there is one, and correct `published.json`.
