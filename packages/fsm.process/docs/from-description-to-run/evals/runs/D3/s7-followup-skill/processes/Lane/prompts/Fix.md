Follow the lane brief. Work on branch when it is set, else on sessionBranch. Restart it from origin/main: its previous pull request has merged, or the branch is new. The restarted branch may be pushed with `--force-with-lease`; where that push is refused, merge the previous pull request's squashed head instead. Never restart it over an open pull request. Write the tests first (docs/process/prevention.md in the workspace), fix the issue, open the pull request and hand back once CI on its head is green. Wait on check runs with a background until-loop and a long timeout. For a CI flake re-run only the failed jobs and file the flake in the project's tracker; never retry inside a test or push an empty commit. If the same flake fails on main and skips a deploy, raise it on its issue. Problems outside the issue's scope become new issues in the project's own tracker after a duplicate check, never part of this pull request; return their references, one per line, in filedIssues, or `none`. The container is shared: use port 0, and stop only processes you started yourself, never by name.

## What to read

- `laneBrief` (a start parameter, through `read_data`): The lane brief's text.
- `notes` (a start parameter, through `read_data`): Per-issue notes: the risk to watch, or first publish needed.
- `workspace` (a start parameter, through `read_data`): The folder holding the process documents (docs/), the skill's templates (skill/) and the checkouts (repos/).
- `sessionBranch` (a start parameter, through `read_data`): The session branch.
- the variable `issue` (through `read_data`): The issue being worked on.
- the variable `checkout` (through `read_data`): The path of the repository's checkout.
- the variable `branch` (through `read_data`): The other branch name the human gave, once the session branch is blocked. It may be absent: then go on without it.
- the file `repository.md` (`Read` it): The repository's deferred bugs and release mechanics.
- the variable `filed` (through `read_data`): Every issue the lane filed, one per line.

## What to produce

- Return the variable `pullRequest` through `submit_outputs`: The issue's pull request number. A whole number.
- Return the variable `headSha` through `submit_outputs`: The head SHA handed back. Plain text.
- Return the variable `filedIssues` through `submit_outputs`: The issues the lane filed on this issue's way, one per line, or `none`. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `handedBack`: The lane handed back a pull request with green CI. It needs `pullRequest`, `headSha`, `filedIssues`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, issues, pull requests and CI runs on GitHub. is reached with the `gh` command (Bash).
