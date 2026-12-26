Write the text of the section for the audience: answer its question and cover each of its points. Do not write the section's heading. When reviewNotes is set, read section.md and revise it to fix each note, keeping what the notes do not name. Otherwise, when changes is not empty, start from previous and make those of the requested changes that concern this section.

## What to read

- `question` (a start parameter, through `read_data`): The question the section answers.
- `heading` (a start parameter, through `read_data`): The section's heading.
- `points` (a start parameter, through `read_data`): The bullet points of what the section will say.
- `subject` (a start parameter, through `read_data`): The report's subject.
- `audience` (a start parameter, through `read_data`): Who the report is for.
- `reportTitle` (a start parameter, through `read_data`): The report's title.
- `changes` (a start parameter, through `read_data`): The changes the requester asked for; empty at the first writing.
- `previous` (a start parameter, through `read_data`): The section's text before the requested changes; empty at the first writing.
- the variable `reviewNotes` (through `read_data`): What the reviewer asks the writer to fix, one item per line. It may be absent: then go on without it.
- the file `section.md` (`Read` it): The section's text, without its heading. It may be absent: then go on without it.

## What to produce

- Write the file `section.md`: The section's text, without its heading. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `drafted`: The writer's section passed the check. It needs `section.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
