Read "When to write a note" in docs/process/handoffs.md of the processRepo folder. When the issues can hold what is left, write no note. Otherwise write note.md: the table of issue, pull request and release; the gate findings fixed before merging; every issue filed along the way; the numbered Waiting on human list. Keep it to what the next session needs to continue, and link what the pull requests and issues already say.

## What to read

- `processRepo` (a start parameter, through `read_data`): The checkout of the root project, holding docs/projects.md, docs/process/ and docs/agents/.
- the file `results.md` (`Read` it): The results of every lane and release, and the issues set aside.
- the file `waiting.md` (`Read` it): Every step waiting on human; blank when none.
- the file `progress.md` (`Read` it): The checkpoint comment.

## What to produce

- Write the file `note.md`: The handoff note. It has the headings `## Issues`, `## Gate findings fixed`, `## Issues filed`, `## Waiting on human`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `noNoteNeeded`: The session found that the issues hold all that is left.
  - `noteDrafted`: The session's handoff note passed the check. It needs `note.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
