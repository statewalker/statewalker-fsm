Apply each fix verdict.md asks for, tests first, push it to the pull request and wait until CI on the new head is green. Wait on check runs with a background until-loop and a long timeout. For a CI flake re-run only the failed jobs and file the flake in the project's tracker; never retry inside a test or push an empty commit. If the same flake fails on main and skips a deploy, raise it on its issue. The container is shared: use port 0, and stop only processes you started yourself, never by name. Return the new head SHA.

## What to read

- `checkout` (a start parameter, through `read_data`): The lane's checkout.
- `repo` (a start parameter, through `read_data`): The repository.
- `pullRequest` (a start parameter, through `read_data`): The pull request's number.
- the file `verdict.md` (`Read` it): The session's verdict and record: each finding's severity and reason, each fix's record row, the gate line and the decision.

## What to produce

- Return the variable `fixedSha` through `submit_outputs`: The head SHA after the fixes, with green CI. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `fixed`: The lane pushed the fixes with green CI. It needs `fixedSha`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, issues, pull requests and CI runs on GitHub. is reached with the `gh` command (Bash).
