Read "Checkpoints" in docs/agents/issue-tracker.md of the processRepo folder, then results.md and waiting.md. Write progress.md in that form: the table has one row per issue, and every step of waiting.md has its own line. Add nothing the two files do not say.

## What to read

- `processRepo` (a start parameter, through `read_data`): The checkout of the root project, holding docs/projects.md, docs/process/ and docs/agents/.
- the file `results.md` (`Read` it): The results of every lane and release, and the issues set aside.
- the file `waiting.md` (`Read` it): Every step waiting on human; blank when none.
- the file `progress.md` (`Read` it): The checkpoint comment. It may be absent: then go on without it.

## What to produce

- Write the file `progress.md`: The checkpoint comment. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `checkpointDrafted`: The session's checkpoint passed the check. It needs `progress.md`. The run checks: `files["progress.md"].startsWith("Progress:") && files["progress.md"].contains("|") && (trim(files["waiting.md"]) == "" || files["progress.md"].contains("Waiting on human:"))`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
