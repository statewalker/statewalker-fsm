Read the tracker config in the repository, then query the tracker for open items: unlabeled (never triaged), needs-triage (evaluation in progress), and needs-info with reporter activity since the last triage notes. When the config puts PRs in scope, include external PRs only, as it defines external, and tag each line [PR] or [issue]. Write attention.md with a section per bucket, oldest item first, its count and one summary line per item. Claim nothingWaiting when all three are empty.

## What to read

- `repo` (a start parameter, through `read_data`): The path of the project repository.
- `trackerConfig` (a start parameter, through `read_data`): The issue-tracker config, a path in the repository: the tracker, whether external PRs are in scope, who is external, how a bare #42 resolves.
- `roleLabels` (a start parameter, through `read_data`): The label string the tracker uses for each canonical role name.

## What to produce

- Write the file `attention.md`: The three buckets, oldest first, with counts and a one-line summary per item. It has the headings `## Unlabeled`, `## Needs triage`, `## Needs info with reporter activity`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `itemsWaiting`: The agent listed items needing attention. It needs `attention.md`.
  - `listed`: The agent found all three buckets empty. It needs `attention.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project issue tracker, with its issues and pull requests. is reached with the `gh` command (Bash).
