Read OUT-OF-SCOPE.md in the docs folder and record the rejection in the repository's .out-of-scope/ as it says. Return the file's path inside the repository.

## What to read

- `repo` (a start parameter, through `read_data`): The project repository's folder, where the tracker's commands run.
- `docs` (a start parameter, through `read_data`): The folder of AGENT-BRIEF.md and OUT-OF-SCOPE.md.
- the file `item.md` (`Read` it): The full issue or PR: body, comments, labels, author, dates and, for a PR, the diff.
- the file `context.md` (`Read` it): What the codebase, the earlier rejections and the earlier triage notes say of the request. It may be absent: then go on without it.
- the file `verification.md` (`Read` it): What happened when the claim was checked, with the code path when confirmed. It may be absent: then go on without it.
- the file `established.md` (`Read` it): Everything resolved during grilling. It may be absent: then go on without it.
- the variable `direction` (through `read_data`): What the maintainer adds to the direction. It may be absent: then go on without it.
- the variable `itemNumber` (through `read_data`): The issue's or pull request's number.

## What to produce

- Return the variable `kbPath` through `submit_outputs`: The .out-of-scope/ file recording the rejection. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `recorded`: The triager recorded the rejection. It needs `kbPath`. The run checks: `outputs.kbPath.contains(".out-of-scope/")`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
