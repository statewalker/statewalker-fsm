Read "When to write a note" in docs/process/handoffs.md and judge whether the issues hold what is left. Only if they cannot, write handoff.md: the table of issue → pull request → release, the gate findings fixed before merging, every issue filed along the way, and the numbered Waiting on human list. Keep it to what the next session needs to continue, and link what the pull requests and issues already say.

## What to read

- `workspace` (a start parameter, through `read_data`): The folder with the process documents, the brief templates and the checkouts.
- the variable `rootTicket` (through `read_data`): The root ticket (owner/repo#n), empty when the human named only a list. It may be absent: then go on without it.
- the file `progress.md` (`Read` it): The table of issue, pull request and release per repository, the gate findings fixed, the issues filed and the Waiting on human lines.
- the file `waiting.md` (`Read` it): The Waiting on human list, empty when nothing waits.

## What to produce

- Write the file `handoff.md`: The handoff note. It has the headings `## Issues`, `## Gate findings`, `## Issues filed`, `## Waiting on human`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `noteWritten`: The session's handoff note passed the check. It needs `handoff.md`.
  - `noteNotNeeded`: The session found the issues hold what is left.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
