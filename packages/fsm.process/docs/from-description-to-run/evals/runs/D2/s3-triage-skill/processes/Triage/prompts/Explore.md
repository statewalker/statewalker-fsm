Read item.md. In repo, read GLOSSARY.md and the ADRs of the area, and explore the code the request concerns, in the glossary's terms. Search for an existing implementation of the requested behaviour by domain concept, not just the request's wording, and write under Redundancy what you found and where you looked. Read `.out-of-scope/*.md` and write under Prior rejection any that resembles this request, or none. Write context.md.

## What to read

- `repo` (a start parameter, through `read_data`): The folder of the project's repository, holding the issue-tracker config, the glossary, the ADRs and .out-of-scope/.
- the file `item.md` (`Read` it): The full issue or PR, and what its prior triage notes resolved and still ask.

## What to produce

- Write the file `context.md`: The relevant code, the redundancy check and the prior-rejection check. It has the headings `## Codebase`, `## Redundancy`, `## Prior rejection`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `explored`: The agent's context passed the check. It needs `context.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
