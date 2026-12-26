Write the section's text in section.md: answer the question, say what each of the points announces, and write for the audience. Leave the heading out: the report adds it. When currentText is not empty, start from it and make the changes that concern this section. When reviewNotes is set, read section.md and revise it to fix each note, keeping what the notes do not name.

## What to read

- `heading` (a start parameter, through `read_data`): The section's heading.
- `question` (a start parameter, through `read_data`): The question the section answers.
- `points` (a start parameter, through `read_data`): The bullet points of what the section says.
- `reportTitle` (a start parameter, through `read_data`): The report's title.
- `subject` (a start parameter, through `read_data`): The report's subject.
- `audience` (a start parameter, through `read_data`): Who the report is for.
- `changes` (a start parameter, through `read_data`): The changes the requester asked for in the named sections; empty the first time.
- `currentText` (a start parameter, through `read_data`): The section's text the changes apply to; empty the first time.
- the variable `reviewNotes` (through `read_data`): What the reviewer asks the writer to fix, one item per line. It may be absent: then go on without it.
- the file `section.md` (`Read` it): The section's text, without its heading. It may be absent: then go on without it.

## What to produce

- Write the file `section.md`: The section's text, without its heading. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `drafted`: The writer's section passed the check. It needs `section.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
