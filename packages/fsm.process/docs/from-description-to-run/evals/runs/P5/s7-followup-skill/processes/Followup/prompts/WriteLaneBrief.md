Read LANE-BRIEF.md in the skillDir folder and write lane-brief.md from it, filled in for this run: the session branch and the process documents to follow. Keep it common to all lanes: each lane is given its own repository, checkout, issues and notes separately.

## What to read

- `branch` (a start parameter, through `read_data`): The session branch: the one branch name every lane uses in its repository.
- `skillDir` (a start parameter, through `read_data`): The folder of this skill, holding LANE-BRIEF.md and REVIEWER-BRIEF.md.
- `processRepo` (a start parameter, through `read_data`): The checkout of the root project, holding docs/projects.md, docs/process/ and docs/agents/.
- the variable `lanes` (through `read_data`): One lane per repository in layer order, lowest first, each with its ordered issues and their notes.

## What to produce

- Write the file `lane-brief.md`: The brief every lane works from. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `briefed`: The session's lane brief passed the check. It needs `lane-brief.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
