Read body.md, the report's sections. Write introduction.md and conclusion.md for the audience, from what the sections say. Give neither file a heading: the report adds them.

## What to read

- the variable `title` (through `read_data`): The report's title.
- the variable `subject` (through `read_data`): The report's subject.
- the variable `audience` (through `read_data`): Who the report is for.
- the file `body.md` (`Read` it): The accepted sections, joined in outline order under their headings.

## What to produce

- Write the file `introduction.md`: The report's introduction, without a heading. Read it first when it exists (Write refuses to replace a file you have not read).
- Write the file `conclusion.md`: The report's conclusion, without a heading. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `framed`: The assistant's introduction and conclusion passed the check. It needs `introduction.md`, `conclusion.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
