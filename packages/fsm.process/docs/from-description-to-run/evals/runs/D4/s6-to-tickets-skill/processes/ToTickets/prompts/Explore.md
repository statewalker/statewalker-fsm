From the conversation and sourceText (when present), find the area of the repository the work touches. Note its current state, the project's domain glossary vocabulary, and the ADRs in that area. Look for opportunities to prefactor the code to make the implementation easier: "Make the change easy, then make the easy change." Under a heading with nothing to report, say so. Do not change the repository.

## What to read

- `conversation` (a start parameter, through `read_data`): The conversation so far: the plan, the decisions and what is asked.
- `repository` (a start parameter, through `read_data`): The folder of the project's repository.
- the variable `sourceText` (through `read_data`): The referenced spec or issue: its full body and comments. It may be absent: then go on without it.

## What to produce

- Return the variable `codeNotes` through `submit_outputs`: What the exploration found: the code's current state, the glossary's terms, the ADRs of the area, and the prefactoring opportunities. Markdown, under the headings ## Current state, ## Glossary, ## ADRs and ## Prefactoring. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `explored`: The planner's code notes passed the check. It needs `codeNotes`. The run checks: `hasHeading(outputs.codeNotes, "Current state") && hasHeading(outputs.codeNotes, "Glossary") && hasHeading(outputs.codeNotes, "ADRs") && hasHeading(outputs.codeNotes, "Prefactoring")`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
