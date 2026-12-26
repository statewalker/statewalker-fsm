Read sections.md. Write the introduction in introduction.md and the conclusion in conclusion.md, for the audience, from what the sections say. Write the text only, without a heading: the report adds them.

## What to read

- the variable `title` (through `read_data`): The report's title.
- the variable `subject` (through `read_data`): The report's subject.
- the variable `audience` (through `read_data`): Who the report is for.
- the file `sections.md` (`Read` it): The accepted sections, joined in outline order.

## What to produce

- Write the file `introduction.md`: The introduction's text, without a heading. Read it first when it exists (Write refuses to replace a file you have not read).
- Write the file `conclusion.md`: The conclusion's text, without a heading. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `framed`: The assistant's introduction and conclusion passed the check. It needs `introduction.md`, `conclusion.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
