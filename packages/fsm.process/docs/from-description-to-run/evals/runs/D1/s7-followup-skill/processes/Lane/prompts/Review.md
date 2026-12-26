Follow REVIEWER-BRIEF.md in workspace. Work in a scratch clone of your own, never the lane's checkout, on port 0, and stop only processes you started. When reviewedSha is empty, review the whole change and try to break it on risk. Otherwise review only the fix diff since reviewedSha, with findings.md and verdict.md as the earlier records. Reproduce each fix through the shipped dependencies and the real transport: a test that skips the production path is no evidence. Name problems outside the change's scope as such. Say so when you find nothing. Return the head you reviewed.

## What to read

- `repo` (a start parameter, through `read_data`): The repository, owner/name.
- `workspace` (a start parameter, through `read_data`): The folder holding the process documents and briefs.
- the variable `pullRequest` (through `read_data`): The address of the pull request handed back.
- the variable `headSha` (through `read_data`): The pull request's head SHA, whose CI is green.
- the variable `risk` (through `read_data`): The risk the change carries.
- the variable `reviewedSha` (through `read_data`): The last commit reviewed; empty before the first pass.
- the file `findings.md` (`Read` it): The reviewer's findings, each with its evidence. It may be absent: then go on without it.
- the file `verdict.md` (`Read` it): The judged findings, the record rows with the gate line, and the decision. It may be absent: then go on without it.

## What to produce

- Write the file `findings.md`: The reviewer's findings, each with its evidence. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `reviewedSha` through `submit_outputs`: The last commit reviewed; empty before the first pass. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `reviewed`: The reviewer's findings cover the current head. It needs `findings.md`, `reviewedSha`. The run checks: `!has(vars.headSha) || outputs.reviewedSha == vars.headSha`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names. When it cannot be reached, write nothing and return no event.

The package registry that serves the released versions. is reached with the `npm` command (Bash). When it cannot be reached, write nothing and return no event.
