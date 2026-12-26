Work by laneBrief, on ticket only. Claim the issue as docs/agents/issue-tracker.md defines. Work on newBranch when it is set, else on branch. Restart that branch from origin/main only after its previous pull request has merged, pushing with --force-with-lease; where that push is refused, merge the previous pull request's squashed head instead. Never restart it over an open pull request. Write the tests first (docs/process/prevention.md), then the fix; open the pull request and wait for CI with a background until-loop. On a CI flake re-run only the failed jobs and file the flake in the project's tracker (when it also fails on main and skips a deploy, raise it on its issue); never retry inside a test or push an empty commit. File a problem outside the issue's scope as a new issue, after a duplicate check, and list it in newIssues. Use port 0 and stop only processes you started. Return the claim, the pull request, its head SHA and the check runs' output. If you cannot bring the issue to green CI, return in humanSteps what you tried, what fails and the exact next steps for the human, and pullRequest if you left one open.

## What to read

- `repo` (a start parameter, through `read_data`): The repository (owner/name).
- `checkout` (a start parameter, through `read_data`): The repository's checkout, in the workspace.
- `branch` (a start parameter, through `read_data`): The lane's branch name.
- `laneBrief` (a start parameter, through `read_data`): The lane brief's text.
- `workspace` (a start parameter, through `read_data`): The folder with the process documents and the checkouts.
- the variable `newBranch` (through `read_data`): The other branch name the human gave. It may be absent: then go on without it.
- the variable `ticket` (through `read_data`): The issue in hand; for a release, the version pull request.
- the variable `note` (through `read_data`): The note on the issue in hand.
- the variable `filedIssues` (through `read_data`): Every issue the lane filed along the way. It may be absent: then go on without it.

## What to produce

- Return the variable `claim` through `submit_outputs`: The claim made on the issue (its comment's URL). Plain text.
- Return the variable `pullRequest` through `submit_outputs`: The pull request in hand (URL), empty when none is open. Plain text.
- Return the variable `headSha` through `submit_outputs`: The pull request's head commit with green CI. Plain text.
- Return the variable `ciChecks` through `submit_outputs`: The check runs' output on headSha. Plain text.
- Return the variable `newIssues` through `submit_outputs`: The issues this step filed for problems outside the issue's scope. A JSON list of strings.
- Return the variable `humanSteps` through `submit_outputs`: The exact steps the human must take. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `handedBack`: The lane handed back a pull request with green CI. It needs `claim`, `pullRequest`, `headSha`, `ciChecks`.
  - `stuck`: The lane found the issue needs a human. It needs `humanSteps`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names.
