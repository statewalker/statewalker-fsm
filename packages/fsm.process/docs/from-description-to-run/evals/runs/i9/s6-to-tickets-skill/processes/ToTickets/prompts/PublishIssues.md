Publish the approved tickets (`tickets`) on the issue tracker at `trackerPath`, with its CLI
`"<trackerPath>/tracker"` (run `"<trackerPath>/tracker" help` first for its commands), using `Bash`.

- Publish one issue per ticket in number order (blockers first), so each ticket's blockers already
  have real issue numbers. Work the frontier: a ticket is published once all its blockers are.
- The issue body follows this template (write it to a file and pass it with `--body-file`):

```
## Parent

#<parentIssue>

## What to build

<what the ticket delivers, end-to-end, from the user's perspective>

## Acceptance criteria

- [ ] <criterion>
- [ ] <criterion>
```

  Omit `## Parent` when `parentIssue` is not given. The blocking edges are set as native links
  (below), so the body has no `## Blocked by` section.
- Set each blocking edge with the tracker's native blocking relationship (`tracker block`).
- When `parentIssue` is given, make each new issue a sub-issue of it (`tracker sub`).
- Apply the label `readyLabel` to each new issue.
- Do NOT close or modify the parent issue (no `edit`, `close` or `comment` on it).

Write `published.md`: one line per operation you ran (issue created, blocking link, sub-issue link,
label applied) with the issue numbers.

Return the variable `issueIds`: a JSON object from each ticket number to its issue number as bare
digits (`{ "1": "21", "2": "22" }`).

When the tracker cannot be reached, write nothing and return nothing.
