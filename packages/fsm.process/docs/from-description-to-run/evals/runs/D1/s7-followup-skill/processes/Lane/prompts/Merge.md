Post the Record of verdict.md on pullRequest, with its gate line. Merge with headSha as expectedHeadSha, then close issue. File each problem verdict.md lists outside the scope as a new issue in the project's tracker, after a duplicate check, and return filed with them added.

## What to read

- the file `verdict.md` (`Read` it): The judged findings, the record rows with the gate line, and the decision.
- the variable `pullRequest` (through `read_data`): The address of the pull request handed back.
- the variable `headSha` (through `read_data`): The pull request's head SHA, whose CI is green.
- the variable `filed` (through `read_data`): The issues filed while working on this pull request. It may be absent: then go on without it.
- the variable `fixes` (through `read_data`): The findings to fix on this pull request, all passes together; empty when there are none. It may be absent: then go on without it.
- the variable `issue` (through `read_data`): The issue being worked. It may be absent: then go on without it.

## What to produce

- Return the variable `recordUrl` through `submit_outputs`: The posted gate record's address. Plain text.
- Return the variable `mergeCommit` through `submit_outputs`: The merge commit. Plain text.
- Return the variable `filed` through `submit_outputs`: The issues filed while working on this pull request. A JSON list of strings.
- Return the variable `event` through `submit_outputs`, one of:
  - `merged`: The lane merged the pull request with its record posted. It needs `recordUrl`, `mergeCommit`. The run checks: `size(outputs.filed) >= 0`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names. When it cannot be reached, write nothing and return no event.

The package registry that serves the released versions. is reached with the `npm` command (Bash). When it cannot be reached, write nothing and return no event.
