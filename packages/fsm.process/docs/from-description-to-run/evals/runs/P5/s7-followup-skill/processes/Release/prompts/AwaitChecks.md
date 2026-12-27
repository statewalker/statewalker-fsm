Wait with a background bash until-loop with a long timeout, never in the foreground. A CI flake: re-run only the failed jobs, and file the flake in the repository's tracker after a duplicate check; never push an empty commit. When the head moves while you wait, wait for the checks of the new head. When a job stays red for another reason, or the same flake fails again after its re-run, return in problem the job, its error and the address of its run. Return in filedNow one line per issue you filed in this step, "- <owner/repo#n>: <title>", or an empty text.

## What to read

- `repository` (a start parameter, through `read_data`): The repository, owner/repo.
- the variable `pullRequest` (through `read_data`): The version pull request's number.
- the variable `filedIssues` (through `read_data`): The issues filed during the release, one per line; blank when none.

## What to produce

- Return the variable `headSha` through `submit_outputs`: The head of the version pull request whose CI is green. Plain text.
- Return the variable `problem` through `submit_outputs`: What stopped the release: the failed job or refused merge, and its error. Plain text.
- Return the variable `filedNow` through `submit_outputs`: The issues this step filed, one per line; an empty text when none. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `checksGreen`: The session saw CI green on the head. It needs `headSha`.
  - `checksRed`: The session saw a job stay red. It needs `problem`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The issue trackers, pull requests and CI of the repositories, reached with gh. is reached with the `gh` command (Bash).
