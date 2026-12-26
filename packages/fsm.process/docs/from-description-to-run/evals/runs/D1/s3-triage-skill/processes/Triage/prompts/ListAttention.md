Read the issue-tracker config in repo. Query the tracker and write three buckets, each oldest first with its count: Unlabeled (never triaged), Needs triage (evaluation in progress), Needs info (only items with reporter activity since the last triage notes). When the config puts PRs in scope, include external PRs only, as the config defines external, and tag each line `[PR]` or `[issue]`. Give each item its number and a one-line summary.

## What to read

- `repo` (a start parameter, through `read_data`): The project's repository folder, with its issue-tracker config.
- `labelMapping` (a start parameter, through `read_data`): Canonical role name to the tracker's label string; empty when it was not provided.

## What to produce

- Write the file `attention.md`: The items needing attention in three buckets, oldest first, with counts and a one-line summary each. It has the headings `## Unlabeled`, `## Needs triage`, `## Needs info`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `attentionListed`: The triager's list of items passed the check. It needs `attention.md`.
  - `nothingWaiting`: The triager found no item in the three buckets.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project issue tracker, holding issues, pull requests, labels and comments. is reached with the `gh` command (Bash). When it cannot be reached, write nothing and return no event.
