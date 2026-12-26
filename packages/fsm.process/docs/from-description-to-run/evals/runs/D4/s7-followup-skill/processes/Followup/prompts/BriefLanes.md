Write lane-brief.md from LANE-BRIEF.md in the workspace. Then make one entry of laneRuns per lane, in the same order: repo, checkout, branch (the session branch), release (the release mechanics), and issues in the lane's order, each with a note (the risk to watch, or "first publish needed"; or the lower-layer release the issue needs before it merges; empty when there is none), buildsOn (from the lane's dependencies) and a batch number from 1. Split a lane of more than batchSize issues into sequential batches of at most batchSize.

## What to read

- `workspace` (a start parameter, through `read_data`): The folder with the process documents, the brief templates and the checkouts.
- `sessionBranch` (a start parameter, through `read_data`): The session's branch name, used in every repository.
- `batchSize` (a start parameter, through `read_data`): The most issues one batch of a lane holds.
- the variable `lanes` (through `read_data`): One lane per repository, lower layers first, each with its issues in order.
- the variable `repositories` (through `read_data`): Each repository's checkout, deferred bugs and release mechanics.

## What to produce

- Write the file `lane-brief.md`: The brief every lane works from. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `laneRuns` through `submit_outputs`: What each lane is started with: its repository, checkout, branch, release mechanics, and ordered issues with batch and note. A JSON list of objects with `repo`, `checkout`, `branch`, `release`, `issues`.
- Return the variable `event` through `submit_outputs`, one of:
  - `briefed`: The session's lane brief and lane entries passed the check. It needs `lane-brief.md`, `laneRuns`. The run checks: `size(outputs.laneRuns) == size(vars.lanes) && vars.lanes.all(l, outputs.laneRuns.exists(r, r.repo == l.repo && r.issues.map(i, i.issue) == l.issues)) && outputs.laneRuns.all(r, r.issues.all(i, size(r.issues.filter(j, j.batch == i.batch)) <= params.batchSize))`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
