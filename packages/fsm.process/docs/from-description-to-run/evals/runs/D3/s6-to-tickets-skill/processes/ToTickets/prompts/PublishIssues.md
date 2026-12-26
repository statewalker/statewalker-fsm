Work as trackerDoc says. For each ticket in the order of tickets, blockers first, create one issue titled with the ticket's title and labelled readyLabel, before starting the next. On a repeated call, create only the issues still missing. The body:

- `## Parent`: a reference to sourceIssue; omit the section when sourceIssue is absent or `none`.
- `## What to build`: the ticket's delivers.
- `## Acceptance criteria`: each criterion as `- [ ] <criterion>`.
- `## Blocked by`: a reference to each blocking issue, or `None (can start immediately)`; omit the section when you set the blockers as native links.

Set each blocking edge with the platform's native blocking relationship where it has one, else in the body. When sourceIssue is an issue, make each new issue its sub-issue. Do NOT close or modify any parent issue. Return issues: for each ticket its id (ticket), the identifier the tracker gave (issue) and the identifiers of the issues blocking it (blockedBy).

## What to read

- `trackerDoc` (a start parameter, through `read_data`): How to work with the configured tracker: its operations.
- `readyLabel` (a start parameter, through `read_data`): The triage label and status given to each ticket.
- the variable `tickets` (through `read_data`): The tickets in dependency order, with blocking edges by ticket id.
- the variable `sourceIssue` (through `read_data`): The source issue's identifier, or `none` when the reference is not an issue. It may be absent: then go on without it.

## What to produce

- Return the variable `issues` through `submit_outputs`: The issue created for each ticket, and the issues blocking it. A JSON list of objects with `ticket`, `issue`, `blockedBy`.
- Return the variable `event` through `submit_outputs`, one of:
  - `published`: The agent's record of created issues passed the check. It needs `issues`. The run checks: `size(outputs.issues) == size(vars.tickets) && vars.tickets.all(t, outputs.issues.exists(i, i.ticket == t.id && i.issue != "" && size(i.blockedBy) == size(t.blockedBy) && t.blockedBy.all(b, outputs.issues.exists(j, j.ticket == b && j.issue in i.blockedBy))))`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The configured issue tracker. is reached with the `gh` command (Bash).
