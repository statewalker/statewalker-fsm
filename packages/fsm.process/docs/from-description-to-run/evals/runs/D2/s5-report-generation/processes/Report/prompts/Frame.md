Read body.md, the report's sections. Write an introduction and a conclusion for the audience that fit them, each as plain text without a heading. Do not present a section marked as a gap as settled.

## What to read

- the variable `reportTitle` (through `read_data`): The report's title.
- the variable `subject` (through `read_data`): The report's subject.
- the variable `audience` (through `read_data`): Who the report is for.
- the file `body.md` (`Read` it): The accepted sections, joined in outline order, each under its heading.

## What to produce

- Write the file `introduction.md`: The introduction's text, without a heading. Read it first when it exists (Write refuses to replace a file you have not read).
- Write the file `conclusion.md`: The conclusion's text, without a heading. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `framed`: The assistant's introduction and conclusion passed the check. It needs `introduction.md`, `conclusion.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
