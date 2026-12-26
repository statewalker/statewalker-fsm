Read the tracker config and label mapping in docs/agents/. Query the open items and write three sections, oldest first: `## Unlabeled` (never triaged), `## Needs triage` (evaluation in progress), `## Needs info with reporter activity` (needs-info where the reporter was active since the last triage notes). Give each section its count and each item one line with its number and a one-line summary. When the config puts PRs in scope, include external PRs only, as the config defines external, and tag each line [PR] or [issue].

## What to read

- `repo` (a start parameter, through `read_data`): The project's repository folder, holding the tracker config and the label mapping under docs/agents/.

## What to produce

- Write the file `attention.md`: The three buckets, oldest first, with counts and a one-line summary per item. It has the headings `## Unlabeled`, `## Needs triage`, `## Needs info with reporter activity`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `listed`: The triager listed the items needing attention. It needs `attention.md`.
  - `shown`: The triager found all three buckets empty. It needs `attention.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project's issue tracker: issues, pull requests, labels and comments. is reached with the `gh` command (Bash).
