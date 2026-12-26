Follow the brief. Work in a scratch clone of your own, never in a lane's checkout. Reproduce the fix through the shipped dependencies, on the production path. The container is shared: use port 0, and stop only processes you started yourself, never by name. Write every finding to findings.md, with what shows it, or that there are none, and return the commit you reviewed.

## What to read

- `repo` (a start parameter, through `read_data`): The repository.
- `pullRequest` (a start parameter, through `read_data`): The pull request's number.
- `headSha` (a start parameter, through `read_data`): The head SHA handed back.
- the file `reviewer-brief.md` (`Read` it): The reviewer's brief, naming the risk the change carries.
- the variable `fixedSha` (through `read_data`): The head SHA after the fixes, with green CI. It may be absent: then go on without it.

## What to produce

- Write the file `findings.md`: The reviewer's findings, or that there are none. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `reviewedSha` through `submit_outputs`: The last commit reviewed. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `reviewed`: The reviewer's findings passed the check. It needs `findings.md`, `reviewedSha`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, issues, pull requests and CI runs on GitHub. is reached with the `gh` command (Bash).
