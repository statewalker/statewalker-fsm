Claim every issue in queue the way docs/agents/issue-tracker.md in workspace defines. Return each issue with its claim's address.

## What to read

- `workspace` (a start parameter, through `read_data`): The folder holding the process documents and this skill's briefs.
- the variable `queue` (through `read_data`): The repositories, lowest layer first, each with its issues in order.

## What to produce

- Return the variable `claims` through `submit_outputs`: The claim made on each issue: its comment's address. A JSON list of objects with `issue`, `url`.
- Return the variable `event` through `submit_outputs`, one of:
  - `claimed`: The session's claims cover every queued issue. It needs `claims`. The run checks: `vars.queue.all(l, l.issues.all(i, outputs.claims.exists(c, c.issue == i)))`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names. When it cannot be reached, write nothing and return no event.

The package registry that serves the released versions. is reached with the `npm` command (Bash). When it cannot be reached, write nothing and return no event.
