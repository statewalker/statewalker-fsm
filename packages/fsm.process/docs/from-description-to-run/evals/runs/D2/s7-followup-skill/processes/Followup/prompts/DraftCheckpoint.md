From results.md write checkpoint.md as docs/agents/issue-tracker.md under projectRoot, "Checkpoints", asks: a `Progress:` comment with a table of issue, pull request and release, then one `Waiting on human:` line with the exact steps for each thing a human must do. Return those lines in waiting (an empty list when there are none).

## What to read

- `projectRoot` (a start parameter, through `read_data`): The folder holding docs/ (the process documents, docs/projects.md) and the skill's LANE-BRIEF.md and REVIEWER-BRIEF.md.
- the file `results.md` (`Read` it): Every lane's results and the issues set aside.
- the file `checkpoint.md` (`Read` it): The checkpoint comment: `Progress:` with the issue, pull request and release table, and the `Waiting on human:` lines. It may be absent: then go on without it.

## What to produce

- Write the file `checkpoint.md`: The checkpoint comment: `Progress:` with the issue, pull request and release table, and the `Waiting on human:` lines. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `waiting` through `submit_outputs`: What waits on a human, one item each with the exact steps. A JSON list of strings.
- Return the variable `event` through `submit_outputs`, one of:
  - `checkpointDrafted`: The session's checkpoint passed the check. It needs `checkpoint.md`. The run checks: `files["checkpoint.md"].contains("Progress:") && has(outputs.waiting) && (size(outputs.waiting) == 0 || files["checkpoint.md"].contains("Waiting on human:"))`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
