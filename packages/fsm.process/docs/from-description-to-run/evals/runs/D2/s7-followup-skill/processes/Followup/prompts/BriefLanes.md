Write lane-brief.md from LANE-BRIEF.md under projectRoot. For each lane give its repository, checkout, branch, its issues in the order lanes has them, its release mechanics, and in notes any per-issue notes (the risk to watch, or `first publish needed`) and the deferred bugs.

## What to read

- `projectRoot` (a start parameter, through `read_data`): The folder holding docs/ (the process documents, docs/projects.md) and the skill's LANE-BRIEF.md and REVIEWER-BRIEF.md.
- the variable `lanes` (through `read_data`): One lane per repository, lower layers first, each with its issues (owner/repo#n) in working order.
- the variable `repositories` (through `read_data`): Per repository: checkout, branch, deferred bugs and release mechanics.

## What to produce

- Write the file `lane-brief.md`: The brief every lane works by, made from LANE-BRIEF.md. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `lanePlans` through `submit_outputs`: Per lane: repository, checkout, branch, ordered issues, per-issue notes and release mechanics. A JSON list of objects with `repo`, `checkout`, `branch`, `issues`, `notes`, `release`.
- Return the variable `event` through `submit_outputs`, one of:
  - `briefed`: The session's lane plans passed the check. It needs `lane-brief.md`, `lanePlans`. The run checks: `vars.lanes.all(l, outputs.lanePlans.exists(q, q.repo == l.repo && q.issues == l.issues))`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
