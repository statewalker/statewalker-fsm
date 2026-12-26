Leave the pull request open. Comment on ticket `Waiting on human:` with the exact steps the human must take, from the findings still open in verdict.md. Return the comment's text and URL.

## What to read

- `ticket` (a start parameter, through `read_data`): The issue the pull request resolves (a version pull request: itself).
- `pr` (a start parameter, through `read_data`): The pull request's number.
- `repo` (a start parameter, through `read_data`): The repository, owner/name.
- the file `verdict.md` (`Read` it): The verdict: every pass's findings with judged severity and reason, the record rows with the gate line, the issues filed. It may be absent: then go on without it.

## What to produce

- Return the variable `humanSteps` through `submit_outputs`: The posted `Waiting on human` comment: the exact steps and its URL. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `holdPosted`: The session posted the Waiting on human comment. It needs `humanSteps`. The run checks: `outputs.humanSteps.contains("Waiting on human:")`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI, reached with gh. is reached with the `gh` command (Bash), on the resource the start parameter `reposDir` names.
