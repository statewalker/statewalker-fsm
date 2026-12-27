For each problem of toFile, look for a duplicate in the repository's tracker, and file a new issue when there is none. When a flake also fails on main and skips a deploy, raise that on its issue. Return in issuesFiled one line per problem, "- <owner/repo#n>: <problem>", saying when the issue was already open.

## What to read

- `repository` (a start parameter, through `read_data`): The repository, owner/repo.
- `pullRequest` (a start parameter, through `read_data`): The pull request's number.
- the variable `toFile` (through `read_data`): Every out-of-scope problem and CI flake of the gate, one per line; blank when none.

## What to produce

- Return the variable `issuesFiled` through `submit_outputs`: The issues filed or commented for the out-of-scope problems and flakes, one per line. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `issuesFiled`: The session filed the problems. It needs `issuesFiled`. The run checks: `outputs.issuesFiled.contains("#")`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The issue trackers, pull requests and CI of the repositories, reached with gh. is reached with the `gh` command (Bash).
