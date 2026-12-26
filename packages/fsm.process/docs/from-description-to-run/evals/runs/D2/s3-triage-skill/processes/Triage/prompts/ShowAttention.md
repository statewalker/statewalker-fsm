Read the issue-tracker config in repo. Query the tracker and write attention.md, one `##` section per bucket, each with its count and its items oldest first, one line of summary per item: Unlabeled (never triaged); needs-triage (evaluation in progress); needs-info (only those with reporter activity since the last triage notes). When the config puts PRs in scope, include external PRs only, as the config defines external, and tag each line `[PR]` or `[issue]`.

## What to read

- `repo` (a start parameter, through `read_data`): The folder of the project's repository, holding the issue-tracker config, the glossary, the ADRs and .out-of-scope/.
- the variable `labels` (through `read_data`): Each canonical role name with its label string in the tracker.

## What to produce

- Write the file `attention.md`: The items needing attention, in three buckets, oldest first. It has the headings `## Unlabeled`, `## needs-triage`, `## needs-info`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `itemsFound`: The tracker holds items needing attention. It needs `attention.md`.
  - `shown`: The tracker holds nothing needing attention. It needs `attention.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project's issue tracker, reached with the CLI its config names (gh). is reached with the `gh` command (Bash).
