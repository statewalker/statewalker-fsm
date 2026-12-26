From verdict.md write `Waiting on human:` with the open finding and the exact steps the human must take. Post it on issue, or on pullRequest when handbackKind is version. Leave the pull request open. File each problem verdict.md lists outside the scope as a new issue, after a duplicate check, and return filed with them added.

## What to read

- the file `verdict.md` (`Read` it): The judged findings, the record rows with the gate line, and the decision. It may be absent: then go on without it.
- the variable `pullRequest` (through `read_data`): The address of the pull request handed back.
- the variable `handbackKind` (through `read_data`): Whether the pull request handed back is an issue's or the version one.
- the variable `issue` (through `read_data`): The issue being worked. It may be absent: then go on without it.
- the variable `filed` (through `read_data`): The issues filed while working on this pull request. It may be absent: then go on without it.

## What to produce

- Return the variable `waitingLine` through `submit_outputs`: The Waiting on human comment as posted. Plain text.
- Return the variable `waitingUrl` through `submit_outputs`: That comment's address. Plain text.
- Return the variable `filed` through `submit_outputs`: The issues filed while working on this pull request. A JSON list of strings.
- Return the variable `event` through `submit_outputs`, one of:
  - `waitPosted`: The session's Waiting on human comment is posted. It needs `waitingLine`, `waitingUrl`. The run checks: `size(outputs.filed) >= 0 && outputs.waitingLine.startsWith("Waiting on human:")`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names. When it cannot be reached, write nothing and return no event.

The package registry that serves the released versions. is reached with the `npm` command (Bash). When it cannot be reached, write nothing and return no event.
