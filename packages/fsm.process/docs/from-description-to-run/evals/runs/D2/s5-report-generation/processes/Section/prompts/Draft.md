Write the section's text so that it answers its question, says what each bullet point announces and suits the audience; leave the heading out. When changeRequest is not empty, start from this section's text in previousReport and make the requested changes that concern it. When reviewNotes is set, revise section.md to fix each note instead, keeping the requested changes.

## What to read

- `heading` (a start parameter, through `read_data`): The section's heading.
- `question` (a start parameter, through `read_data`): The question the section answers.
- `bullets` (a start parameter, through `read_data`): What the section will say.
- `subject` (a start parameter, through `read_data`): The report's subject.
- `audience` (a start parameter, through `read_data`): Who the report is for.
- `changeRequest` (a start parameter, through `read_data`): The changes the requester asked for in the sections being redone; empty the first time.
- `previousReport` (a start parameter, through `read_data`): The report as last assembled, holding this section's previous text; empty the first time.
- the variable `reviewNotes` (through `read_data`): What the reviewer asks to fix, one item per line. It may be absent: then go on without it.
- the file `section.md` (`Read` it): The section's text, without its heading. It may be absent: then go on without it.

## What to produce

- Write the file `section.md`: The section's text, without its heading. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `drafted`: The writer's section passed the check. It needs `section.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
