Read item.md. Under Prior triage, say what earlier triage notes resolved, which outstanding questions the reporter has answered and which remain. Explore the repository with its glossary and the ADRs of the area and summarise the relevant code. Under Redundancy, search for an existing implementation of the requested behaviour by domain concept, not just the request's wording, and report where you looked and what you found. Under Prior rejection, read .out-of-scope/*.md and name any that resembles this request.

## What to read

- `repo` (a start parameter, through `read_data`): The path of the project repository.
- the file `item.md` (`Read` it): The full item: body, comments, labels, author, dates and, for a PR, the diff.

## What to produce

- Write the file `findings.md`: What the codebase and earlier triage say of the request. It has the headings `## Prior triage`, `## Codebase`, `## Redundancy`, `## Prior rejection`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `gathered`: The agent's findings passed the check. It needs `findings.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
