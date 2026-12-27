Propose the outline of the report from its subject, audience and questions: a title and one section per question, in the order of the questions. Give each section its number as id ("1", "2", ...), the question it answers copied word for word, a heading, and two or three bullet points of what it will say. When outlineComments is set, revise the title and sections you are given to answer each comment, keeping what the comments do not touch.

## What to read

- the variable `subject` (through `read_data`): The report's subject.
- the variable `audience` (through `read_data`): Who the report is for.
- the variable `questions` (through `read_data`): The questions the report must answer, one to eight.
- the variable `outlineComments` (through `read_data`): The requester's comments on the outline sent back. It may be absent: then go on without it.
- the variable `title` (through `read_data`): The report's title. It may be absent: then go on without it.
- the variable `sections` (through `read_data`): The outline: one section per question, in order, each with its number as id, the question it answers, its heading and two or three bullet points. It may be absent: then go on without it.

## What to produce

- Return the variable `title` through `submit_outputs`: The report's title. Plain text.
- Return the variable `sections` through `submit_outputs`: The outline: one section per question, in order, each with its number as id, the question it answers, its heading and two or three bullet points. A JSON list of objects with `id`, `question`, `heading`, `bullets`.
- Return the variable `event` through `submit_outputs`, one of:
  - `outlined`: The assistant's outline passed the check. It needs `title`, `sections`. The run checks: `outputs.sections.map(s, s.question) == vars.questions && outputs.sections.all(s, trim(s.heading) != "" && size(s.bullets) >= 2 && size(s.bullets) <= 3 && slug(s.id) == s.id && size(outputs.sections.filter(t, t.id == s.id)) == 1)`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
