Read request and source.md, then explore the code in repository that the work touches. Note its current state, the project's domain glossary terms, and the ADRs in the area. Look for opportunities to prefactor the code to make the implementation easier: make the change easy, then make the easy change. Where there is no glossary, no ADR or no prefactoring worth doing, say so under its heading. Change no code.

## What to read

- `request` (a start parameter, through `read_data`): The plan, spec or conversation to break into tickets.
- `repository` (a start parameter, through `read_data`): The path of the codebase.
- the file `source.md` (`Read` it): The reference's full body and comments, or the conversation when no reference was passed.

## What to produce

- Write the file `codebase.md`: What the exploration found. It has the headings `## Current state`, `## Glossary`, `## ADRs`, `## Prefactoring`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `explored`: The agent's codebase notes passed the check. It needs `codebase.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
