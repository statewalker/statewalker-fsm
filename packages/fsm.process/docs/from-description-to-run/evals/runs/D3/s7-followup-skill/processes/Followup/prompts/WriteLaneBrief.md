Write lane-brief.md from the template skill/LANE-BRIEF.md in the workspace, filled in for these lanes.

## What to read

- `workspace` (a start parameter, through `read_data`): The folder holding the process documents (docs/), the skill's templates (skill/) and the checkouts (repos/).
- the variable `lanes` (through `read_data`): One lane per repository, lower layers first: repo, its ordered issue references, and per-issue notes.

## What to produce

- Write the file `lane-brief.md`: The brief every lane works from. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `briefed`: The session's lane brief passed the check. It needs `lane-brief.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
