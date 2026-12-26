Read the repository, changing nothing, for the area the request and source.md touch. Write codebase.md: under Current state, how the code works today; under Glossary, the project's domain terms the tickets should use; under ADRs, the decisions to respect in this area; under Prefactoring, changes that would make the implementation easier (make the change easy, then make the easy change). Say `None found` under a heading with nothing to report.

## What to read

- `request` (a start parameter, through `read_data`): The plan, spec or conversation context to break into tickets.
- `repository` (a start parameter, through `read_data`): The path of the project's repository.
- the file `source.md` (`Read` it): The source of the work: the reference's full body and comments, or the conversation context.

## What to produce

- Write the file `codebase.md`: The current state of the code, its vocabulary, ADRs and prefactoring opportunities, explored now or noted earlier. It has the headings `## Current state`, `## Glossary`, `## ADRs`, `## Prefactoring`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `surveyed`: The agent's codebase notes passed the check. It needs `codebase.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
