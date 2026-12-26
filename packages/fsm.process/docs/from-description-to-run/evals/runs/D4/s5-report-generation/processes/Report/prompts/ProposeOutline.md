Propose a title and one section per question, in the order the report should read. Give each section a heading no other section has, its question copied word for word from questions, and two or three bullet points of what it will say. When outlineComments is set, revise the outline in title and sections to answer the comments, keeping what they do not touch.

## What to read

- the variable `subject` (through `read_data`): The report's subject.
- the variable `audience` (through `read_data`): Who the report is for.
- the variable `questions` (through `read_data`): The questions the report must answer.
- the variable `outlineComments` (through `read_data`): The requester's comments on the outline sent back. It may be absent: then go on without it.
- the variable `title` (through `read_data`): The report's title. It may be absent: then go on without it.
- the variable `sections` (through `read_data`): The outline's sections in order: each its heading, the question it answers (word for word) and two or three bullet points. It may be absent: then go on without it.

## What to produce

- Return the variable `title` through `submit_outputs`: The report's title. Plain text.
- Return the variable `sections` through `submit_outputs`: The outline's sections in order: each its heading, the question it answers (word for word) and two or three bullet points. A JSON list of objects with `heading`, `question`, `points`.
- Return the variable `event` through `submit_outputs`, one of:
  - `outlined`: The assistant's outline passed the check. It needs `title`, `sections`. The run checks: `size(outputs.sections) == size(vars.questions) && vars.questions.all(q, outputs.sections.exists(s, s.question == q)) && outputs.sections.all(s, trim(s.heading) != "" && size(s.points) >= 2 && size(s.points) <= 3 && size(outputs.sections.filter(o, slug(o.heading) == slug(s.heading))) == 1)`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
