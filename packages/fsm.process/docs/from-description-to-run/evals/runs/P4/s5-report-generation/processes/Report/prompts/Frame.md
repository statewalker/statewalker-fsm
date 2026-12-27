Read body.md, the joined sections. Write an introduction and a conclusion for the audience, resting only on what the sections say. Return each as text without a heading; do not change the sections.

## What to read

- the variable `title` (through `read_data`): The report's title.
- the variable `subject` (through `read_data`): The report's subject.
- the variable `audience` (through `read_data`): Who the report is for.
- the variable `questions` (through `read_data`): The questions the report must answer, one to eight.
- the file `body.md` (`Read` it): The accepted sections, joined in outline order.

## What to produce

- Return the variable `introduction` through `submit_outputs`: The report's introduction, without a heading. Plain text.
- Return the variable `conclusion` through `submit_outputs`: The report's conclusion, without a heading. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `framed`: The assistant returned the introduction and the conclusion. It needs `introduction`, `conclusion`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
