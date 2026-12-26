Read the source of the work (conversation, and referenceText when present), then the code it touches in the repository. Return explorationNotes with four "## " headings: under Current state, how that code works today; under Glossary, the project's domain terms to use in tickets; under ADRs, the decisions to respect in this area; under Prefactoring, changes that would make the implementation easier ("Make the change easy, then make the easy change"). Write "None found" under a heading with nothing to report. Change nothing in the repository.

## What to read

- `conversation` (a start parameter, through `read_data`): The conversation so far: the plan or spec to break down, and any instructions. Empty when only a reference is given.
- `repository` (a start parameter, through `read_data`): The path of the project's repository.
- the variable `referenceText` (through `read_data`): The full body and comments of the reference the user passed. It may be absent: then go on without it.

## What to produce

- Return the variable `explorationNotes` through `submit_outputs`: What was found in the codebase: the notes passed in, or the exploration's, under the headings Current state, Glossary, ADRs and Prefactoring; empty until explored. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `explored`: The planner's exploration notes passed the check. It needs `explorationNotes`. The run checks: `hasHeading(outputs.explorationNotes, "Current state") && hasHeading(outputs.explorationNotes, "Glossary") && hasHeading(outputs.explorationNotes, "ADRs") && hasHeading(outputs.explorationNotes, "Prefactoring")`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The configured issue tracker and the project repository the agent works in. is reached with the `gh` command (Bash), on the resource the start parameter `repository` names. When it cannot be reached, write nothing and return no event.
