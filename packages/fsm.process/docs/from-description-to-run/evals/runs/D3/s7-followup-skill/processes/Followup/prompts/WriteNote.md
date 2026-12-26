Read docs/process/handoffs.md, "When to write a note", in the workspace and decide whether the issues can hold what is left. If they cannot, write handoff.md with the table, the findings, the filed issues and the numbered waiting list, linking what the pull requests and issues already say; commit it in its subject's handoffs/ folder in the session's root pull request and return its link.

## What to read

- `workspace` (a start parameter, through `read_data`): The folder holding the process documents (docs/), the skill's templates (skill/) and the checkouts (repos/).
- the variable `issueTable` (through `read_data`): A Markdown table of issue, pull request and release.
- the variable `findingsFixed` (through `read_data`): The gate findings that were fixed before merging, or `none`.
- the variable `filedList` (through `read_data`): Every issue filed along the way, or `none`.
- the variable `waitingList` (through `read_data`): The numbered list of what waits on the human, each with its exact steps, or `none`.
- the variable `checkpointUrl` (through `read_data`): The Progress comment's URL.

## What to produce

- Write the file `handoff.md`: The handoff note as committed. It has the headings `## Issues`, `## Gate findings fixed`, `## Issues filed`, `## Waiting on human`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `noteLink` through `submit_outputs`: The committed note's link. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `noteNotNeeded`: The session found that the issues hold what is left.
  - `noteCommitted`: The session committed the handoff note. It needs `handoff.md`, `noteLink`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, issues, pull requests and CI runs on GitHub. is reached with the `gh` command (Bash).
