Make the fixes verdict asks for before the merge, if any, tests first, push them and wait for green CI. Then post record on the pull request exactly as given. Do not merge. Return the head SHA (unchanged when nothing was fixed), the check runs' output and the record's URL.

## What to read

- `repo` (a start parameter, through `read_data`): The repository (owner/name).
- `checkout` (a start parameter, through `read_data`): The repository's checkout, in the workspace.
- `laneBrief` (a start parameter, through `read_data`): The lane brief's text.
- `workspace` (a start parameter, through `read_data`): The folder with the process documents and the checkouts.
- the variable `verdict` (through `read_data`): Each finding with its judged severity, reason and fix, and the decision.
- the variable `record` (through `read_data`): The pull request's gate record so far: each pass's rows and gate line.
- the variable `pullRequest` (through `read_data`): The pull request in hand (URL), empty when none is open.
- the variable `headSha` (through `read_data`): The pull request's head commit with green CI.
- the variable `ticket` (through `read_data`): The issue in hand; for a release, the version pull request.

## What to produce

- Return the variable `headSha` through `submit_outputs`: The pull request's head commit with green CI. Plain text.
- Return the variable `ciChecks` through `submit_outputs`: The check runs' output on headSha. Plain text.
- Return the variable `recordUrl` through `submit_outputs`: The posted gate record. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `recordPosted`: The lane posted the gate record on a green head. It needs `headSha`, `ciChecks`, `recordUrl`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names.
