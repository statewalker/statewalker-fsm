Parse any prior triage notes in item.md: what is resolved, and which outstanding questions the reporter has answered. Explore the codebase with its glossary, respecting the ADRs in the area. Redundancy: search for an existing implementation of the requested behavior by domain concept, not just the request's wording, and report where you looked. Prior rejection: read .out-of-scope/*.md and surface any that resembles the request. Say none where a section has nothing.

## What to read

- `repo` (a start parameter, through `read_data`): The project repository's folder, where the tracker's commands run.
- the file `item.md` (`Read` it): The full issue or PR: body, comments, labels, author, dates and, for a PR, the diff.

## What to produce

- Write the file `context.md`: What the codebase, the earlier rejections and the earlier triage notes say of the request. It has the headings `## Codebase summary`, `## Redundancy`, `## Prior rejection`, `## Prior triage notes`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `gathered`: The triager's context passed the check. It needs `context.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
