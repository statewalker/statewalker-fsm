Write lane-brief.md from LANE-BRIEF.md in workspace. Tell lanes to use port 0, to stop only processes they started and never by name, and to wait on CI in the background. Then lay out lanes, keeping the order of queue: each issue with its batch, numbered from 1, and its notes: the risk to watch, or "first publish needed".

## What to read

- `workspace` (a start parameter, through `read_data`): The folder holding the process documents and this skill's briefs.
- `batchSize` (a start parameter, through `read_data`): The most issues one batch of a lane holds.
- the variable `queue` (through `read_data`): The repositories, lowest layer first, each with its issues in order.
- the variable `repositories` (through `read_data`): Each repository ready for its lane: checkout, branch, deferred bugs and release mechanics.

## What to produce

- Write the file `lane-brief.md`: The brief every lane follows, written from LANE-BRIEF.md. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `lanes` through `submit_outputs`: One lane per repository, lowest layer first: its issues with their batch and notes. A JSON list of objects with `repo`, `checkout`, `branch`, `mechanics`, `issues`.
- Return the variable `event` through `submit_outputs`, one of:
  - `briefed`: The session's lanes passed the check. It needs `lane-brief.md`, `lanes`. The run checks: `(!has(vars.queue) || vars.queue.all(q, outputs.lanes.exists(l, l.repo == q.repo && q.issues.all(i, l.issues.exists(j, j.id == i))))) && outputs.lanes.all(l, l.issues.all(i, l.issues.filter(j, j.batch == i.batch).size() <= params.batchSize))`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
