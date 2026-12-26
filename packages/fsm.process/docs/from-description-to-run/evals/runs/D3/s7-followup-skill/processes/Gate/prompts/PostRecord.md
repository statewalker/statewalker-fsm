Post the record from verdict.md on the pull request, its `<!-- gate: ... -->` line included, with the head SHA to merge: fixedSha when set, else headSha. Return its URL.

## What to read

- `repo` (a start parameter, through `read_data`): The repository.
- `pullRequest` (a start parameter, through `read_data`): The pull request's number.
- `headSha` (a start parameter, through `read_data`): The head SHA handed back.
- the file `verdict.md` (`Read` it): The session's verdict and record: each finding's severity and reason, each fix's record row, the gate line and the decision.
- the variable `fixedSha` (through `read_data`): The head SHA after the fixes, with green CI. It may be absent: then go on without it.

## What to produce

- Return the variable `recordUrl` through `submit_outputs`: The posted record's URL. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `recordPosted`: The lane posted the gate record. It needs `recordUrl`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, issues, pull requests and CI runs on GitHub. is reached with the `gh` command (Bash).
