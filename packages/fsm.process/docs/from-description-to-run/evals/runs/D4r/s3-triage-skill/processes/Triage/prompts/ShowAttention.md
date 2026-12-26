Query the tracker for open items: unlabeled (never triaged); needs-triage; needs-info with reporter activity since the last triage notes. When the tracker config puts PRs in scope, include external PRs only, as the config defines external, and tag each line [PR] or [issue]. Write the three buckets oldest first, each with its count and one line per item with its number.

## What to read

- `repo` (a start parameter, through `read_data`): The project repository's folder, where the tracker's commands run.
- the variable `labelMap` (through `read_data`): The tracker's label for each canonical role, one `role: label` per line.

## What to produce

- Write the file `attention.md`: The three buckets, oldest first, with counts and a one-line summary per item. It has the headings `## Unlabeled`, `## Needs triage`, `## Needs info with reporter activity`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `itemsFound`: The triager listed items needing attention. It needs `attention.md`.
  - `listed`: The triager found no item needing attention. It needs `attention.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project issue tracker, reached with the gh CLI from the repository. is reached with the `gh` command (Bash).
