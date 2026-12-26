Work the one issue named in issue, by laneBrief and its notes. Claim it as docs/agents/issue-tracker.md under projectRoot defines. When the previous pull request on this branch has merged, restart branch from origin/main and push with --force-with-lease; where that push is refused, merge the previous pull request's squashed head instead. Never restart the branch over an open pull request. In checkout, write the tests first (docs/process/prevention.md), fix the issue, and open the pull request. Wait for CI in a background until-loop with a long timeout. On a CI flake re-run only the failed jobs and file the flake in the project's tracker, or raise it on its issue if it also fails on main and skips a deploy; never retry inside a test or push an empty commit. File problems outside the issue's scope as new issues after a duplicate check. Use port 0 and stop only processes you started, never by name. Hand back once CI on the head is green: the pull request, its head SHA, the risk it carries, and what you filed (or `none`).

## What to read

- `repo` (a start parameter, through `read_data`): The repository, owner/name.
- `checkout` (a start parameter, through `read_data`): The lane's checkout.
- `notes` (a start parameter, through `read_data`): Per-issue notes and deferred bugs.
- `laneBrief` (a start parameter, through `read_data`): The lane brief's text.
- `projectRoot` (a start parameter, through `read_data`): The folder holding the process documents and briefs.
- the variable `branch` (through `read_data`): The branch the lane works on.
- the variable `issue` (through `read_data`): The issue being worked, owner/repo#n.

## What to produce

- Return the variable `pr` through `submit_outputs`: The issue's pull request number. A whole number.
- Return the variable `headSha` through `submit_outputs`: The head SHA handed back, CI green. Plain text.
- Return the variable `risk` through `submit_outputs`: The risk the change carries. Plain text.
- Return the variable `filed` through `submit_outputs`: Issues filed for problems outside the issue's scope, or `none`. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `workHandedBack`: The lane handed back a pull request with CI green. It needs `pr`, `headSha`, `risk`, `filed`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI, reached with gh. is reached with the `gh` command (Bash), on the resource the start parameter `reposDir` names.
