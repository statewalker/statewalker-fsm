Explore repo with its domain glossary, respecting the ADRs in the area. Redundancy: search for an existing implementation of the requested behaviour by domain concept, not only the request's wording; report where you looked and where it lives if found. Prior rejection: read `.out-of-scope/*.md` and surface any that resembles the request.

## What to read

- `repo` (a start parameter, through `read_data`): The project's repository folder, with its issue-tracker config.
- the file `item.md` (`Read` it): The full issue or pull request: body, comments, labels, author, dates, the diff for a PR, and prior triage notes.

## What to produce

- Write the file `findings.md`: What the codebase shows about the request, where the redundancy search looked, and any similar prior rejection. It has the headings `## Codebase summary`, `## Redundancy`, `## Prior rejection`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `alreadyImplemented` through `submit_outputs`: Whether the requested behaviour already exists in the codebase. true or false.
- Return the variable `event` through `submit_outputs`, one of:
  - `explored`: The triager's findings passed the check. It needs `findings.md`, `alreadyImplemented`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project issue tracker, holding issues, pull requests, labels and comments. is reached with the `gh` command (Bash). When it cannot be reached, write nothing and return no event.
