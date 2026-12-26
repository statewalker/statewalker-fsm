Follow brief. Fix each finding verdict.md asks to fix, tests first through the production path, and push to pullRequest. Fix nothing outside its scope. Wait in the background until CI on the new head is green; on a flake re-run only the failed jobs and file it.

## What to read

- `checkout` (a start parameter, through `read_data`): The lane's checkout.
- `brief` (a start parameter, through `read_data`): The lane brief.
- the file `verdict.md` (`Read` it): The judged findings, the record rows with the gate line, and the decision.
- the variable `fixes` (through `read_data`): The findings to fix on this pull request, all passes together; empty when there are none. It may be absent: then go on without it.
- the variable `pullRequest` (through `read_data`): The address of the pull request handed back.

## What to produce

- Return the variable `headSha` through `submit_outputs`: The pull request's head SHA, whose CI is green. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `fixed`: The lane pushed the fixes with green CI. It needs `headSha`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names. When it cannot be reached, write nothing and return no event.

The package registry that serves the released versions. is reached with the `npm` command (Bash). When it cannot be reached, write nothing and return no event.
