Leave the pull request open. Comment `Waiting on human: …` on the ticket with the exact steps the human must take, from verdict.md. Return the comment's URL.

## What to read

- `ticket` (a start parameter, through `read_data`): The issue the pull request resolves, or the version pull request itself.
- `pullRequest` (a start parameter, through `read_data`): The pull request's number.
- `repo` (a start parameter, through `read_data`): The repository.
- the file `verdict.md` (`Read` it): The session's verdict and record: each finding's severity and reason, each fix's record row, the gate line and the decision. It may be absent: then go on without it.

## What to produce

- Return the variable `waitingUrl` through `submit_outputs`: The Waiting on human comment's URL. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `waitingPosted`: The session posted the Waiting on human comment. It needs `waitingUrl`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, issues, pull requests and CI runs on GitHub. is reached with the `gh` command (Bash).
