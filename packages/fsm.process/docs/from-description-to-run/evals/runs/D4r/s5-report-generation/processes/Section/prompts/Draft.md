Write section.md: the section's text, saying what its bullets announce and answering its question for the audience. Leave out the heading: the report adds it. When changes is not empty, start from this section's text in currentReport and make the changes that concern it. When reviewNotes is set, read section.md and revise it to fix each note, keeping the rest.

## What to read

- `heading` (a start parameter, through `read_data`): The section's heading.
- `question` (a start parameter, through `read_data`): The question the section answers.
- `bullets` (a start parameter, through `read_data`): What the section will say.
- `subject` (a start parameter, through `read_data`): The report's subject.
- `audience` (a start parameter, through `read_data`): Who the report is for.
- `title` (a start parameter, through `read_data`): The report's title.
- `changes` (a start parameter, through `read_data`): The changes the requester asks for in the sections being written again; empty the first time.
- `currentReport` (a start parameter, through `read_data`): The assembled report the changes are about; empty the first time.
- the file `section.md` (`Read` it): The section's text, without its heading. It may be absent: then go on without it.
- the variable `reviewNotes` (through `read_data`): What the reviewer asks to fix, one item per line. It may be absent: then go on without it.

## What to produce

- Write the file `section.md`: The section's text, without its heading. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `drafted`: The writer's section passed the check. It needs `section.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
