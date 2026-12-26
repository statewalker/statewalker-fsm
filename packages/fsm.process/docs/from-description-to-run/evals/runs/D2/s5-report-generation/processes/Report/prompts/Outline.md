Propose a title and exactly one section per question, in a sensible reading order. When outlineComments is set, revise the current reportTitle and sections to meet the comments, keeping what they do not touch.

## What to read

- the variable `subject` (through `read_data`): The report's subject.
- the variable `audience` (through `read_data`): Who the report is for.
- the variable `questions` (through `read_data`): The questions the report must answer, one to eight.
- the variable `outlineComments` (through `read_data`): The requester's comments on the outline sent back. It may be absent: then go on without it.
- the variable `reportTitle` (through `read_data`): The report's title. It may be absent: then go on without it.
- the variable `sections` (through `read_data`): The outline's sections in order, one per question: a short unique id (lower-case words joined by hyphens), the question it answers, its heading, and two or three bullet points of what it will say. It may be absent: then go on without it.

## What to produce

- Return the variable `reportTitle` through `submit_outputs`: The report's title. Plain text.
- Return the variable `sections` through `submit_outputs`: The outline's sections in order, one per question: a short unique id (lower-case words joined by hyphens), the question it answers, its heading, and two or three bullet points of what it will say. A JSON list of objects with `id`, `question`, `heading`, `bullets`.
- Return the variable `event` through `submit_outputs`, one of:
  - `proposed`: The assistant's outline passed the check. It needs `reportTitle`, `sections`. The run checks: `size(outputs.sections) == size(vars.questions) && outputs.sections.all(s, trim(s.heading) != "" && size(s.bullets) >= 2 && size(s.bullets) <= 3 && s.id != "" && s.id == slug(s.id) && size(outputs.sections.filter(t, t.id == s.id)) == 1)`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
