Read docs/process/handoffs.md under projectRoot, "When to write a note", and judge whether the issues can hold what is left. If they cannot, write handoff-note.md from results.md: the table of issue, pull request and release; the gate findings fixed before merging; every issue filed along the way; the numbered Waiting on human list. Keep it to what the next session needs to continue, and link what the pull requests and issues already say.

## What to read

- `projectRoot` (a start parameter, through `read_data`): The folder holding docs/ (the process documents, docs/projects.md) and the skill's LANE-BRIEF.md and REVIEWER-BRIEF.md.
- the file `results.md` (`Read` it): Every lane's results and the issues set aside.
- the file `checkpoint.md` (`Read` it): The checkpoint comment: `Progress:` with the issue, pull request and release table, and the `Waiting on human:` lines.

## What to produce

- Write the file `handoff-note.md`: The handoff note: what the next session needs, linking the rest. It has the headings `## Issues`, `## Gate findings fixed`, `## Issues filed`, `## Waiting on human`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `noteDrafted`: The session's handoff note passed the check. It needs `handoff-note.md`.
  - `noteNotNeeded`: The session found the issues hold what is left.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
