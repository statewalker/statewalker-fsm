Decide by "When to write a note" in docs/process/handoffs.md in workspace. When a note is needed, write under Issues the table issue → pull request → release; under Gate findings fixed those fixed before merging; under Issues filed every issue filed along the way; under Waiting on human the numbered list. Keep it to what the next session needs, and link what the pull requests and issues already say.

## What to read

- `workspace` (a start parameter, through `read_data`): The folder holding the process documents and this skill's briefs.
- the file `progress.md` (`Read` it): The checkpoint: a `Progress:` line, the issue, pull request and release table, and `Waiting on human:` lines.
- the file `lanes.md` (`Read` it): What every lane handed back: its issues, pull requests, waiting lines and release state.
- the variable `waitingList` (through `read_data`): What is blocked on the human, one exact step each; empty when nothing is. It may be absent: then go on without it.
- the file `releases.md` (`Read` it): One line per repository: released, or held and why.

## What to produce

- Write the file `handoff.md`: The handoff note: only what the next session needs, linking the rest. It has the headings `## Issues`, `## Gate findings fixed`, `## Issues filed`, `## Waiting on human`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `noteWritten`: The session's handoff note passed the check. It needs `handoff.md`.
  - `noteNotNeeded`: The session judged that the issues hold everything left.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
