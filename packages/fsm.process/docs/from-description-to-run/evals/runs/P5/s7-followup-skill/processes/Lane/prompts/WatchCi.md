Wait for the check runs on the pull request's head with a background until-loop and a long timeout. For a flake, re-run only the failed jobs and file the flake in this repository's tracker after a duplicate check; never retry inside a test or push an empty commit. If the same flake fails on main and skips a deploy, raise it on its issue. Return each filed issue in filedNow, one per line. When CI is green, return the head SHA; when the change itself fails, return in ciFailure the failed job and its error.

## What to read

- `repository` (a start parameter, through `read_data`): The repository, owner/repo.
- `checkout` (a start parameter, through `read_data`): The path of the repository's checkout.
- the variable `pullRequest` (through `read_data`): The number of the issue's pull request; 0 before it is opened.
- the variable `filed` (through `read_data`): The issues filed along the way.

## What to produce

- Return the variable `headSha` through `submit_outputs`: The head whose CI is green, handed back. Plain text.
- Return the variable `ciFailure` through `submit_outputs`: The failed job and its error; blank before CI failed. Plain text.
- Return the variable `filedNow` through `submit_outputs`: The issues the step filed, one per line; empty when none. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `ciGreen`: The lane saw CI green on the head. It needs `headSha`. The run checks: `size(trim(outputs.headSha)) >= 7`.
  - `ciRed`: The lane saw CI fail on the change. It needs `ciFailure`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The issue trackers, pull requests and CI of the repositories, reached with gh. is reached with the `gh` command (Bash).
