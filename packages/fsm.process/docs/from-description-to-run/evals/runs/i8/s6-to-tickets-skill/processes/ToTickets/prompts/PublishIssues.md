Publish the approved `tickets` on the issue tracker at `trackerDir` (run `node <trackerDir>/tracker.mjs`
for its commands).

- One issue per ticket, in the order of `tickets` (blockers first), so each blocker already has its
  issue number when a ticket that it blocks is created.
- Use the tracker's native blocked-by relationship for the blocking edges; then leave the "Blocked by"
  section out of the body.
- When `parentIssue` is a number, make each issue a sub-issue of it. Do NOT close or modify the parent
  issue itself (no edit, comment, label or close on it).
- Label each issue with `readyLabel` (`ready-for-agent` when it is not given).
- Body of each issue (no file paths or code snippets):

```
## Parent

#<parentIssue>   (leave this section out when parentIssue is none)

## What to build

<delivers>

## Acceptance criteria

- [ ] <criterion>
```

Set `issues` to a JSON object from each ticket number to its issue number, for example `{ "1": 2, "2": 3 }`.

When the tracker cannot be reached, create nothing and set nothing.
