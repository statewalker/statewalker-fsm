Fix each finding verdict asks to fix, tests first, and push to the pull request. Wait for CI with a background until-loop; re-run only failed jobs on a flake. Return the new head SHA and the check runs' output.

## What to read

- `repo` (a start parameter, through `read_data`): The repository (owner/name).
- `checkout` (a start parameter, through `read_data`): The repository's checkout, in the workspace.
- `laneBrief` (a start parameter, through `read_data`): The lane brief's text.
- `workspace` (a start parameter, through `read_data`): The folder with the process documents and the checkouts.
- the variable `verdict` (through `read_data`): Each finding with its judged severity, reason and fix, and the decision.
- the variable `pullRequest` (through `read_data`): The pull request in hand (URL), empty when none is open.
- the variable `ticket` (through `read_data`): The issue in hand; for a release, the version pull request.

## What to produce

- Return the variable `headSha` through `submit_outputs`: The pull request's head commit with green CI. Plain text.
- Return the variable `ciChecks` through `submit_outputs`: The check runs' output on headSha. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `criticalFixed`: The lane pushed the fix with green CI. It needs `headSha`, `ciChecks`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names.
