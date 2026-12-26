Propose a title and one section per question, in the order of questions. Give each section an id (s1, s2, … in order), a heading, the question it answers, and in points two or three bullet points of what it will say to this audience. When outlineComments is set, revise the outline in title and sections to follow the comments, keeping what they do not name.

## What to read

- the variable `subject` (through `read_data`): The report's subject.
- the variable `audience` (through `read_data`): Who the report is for.
- the variable `questions` (through `read_data`): The one to eight questions the report must answer.
- the variable `outlineComments` (through `read_data`): The requester's comments on the outline. It may be absent: then go on without it.
- the variable `title` (through `read_data`): The report's title. It may be absent: then go on without it.
- the variable `sections` (through `read_data`): The outline's sections in order: id, heading, the question answered and two or three bullet points. It may be absent: then go on without it.

## What to produce

- Return the variable `title` through `submit_outputs`: The report's title. Plain text.
- Return the variable `sections` through `submit_outputs`: The outline's sections in order: id, heading, the question answered and two or three bullet points. A JSON list of objects with `id`, `heading`, `question`, `points`.
- Return the variable `event` through `submit_outputs`, one of:
  - `proposed`: The assistant's outline passed the check. It needs `title`, `sections`. The run checks: `size(outputs.sections) == size(vars.questions) && outputs.sections.all(s, s.id != "" && slug(s.id) == s.id && trim(s.heading) != "" && size(s.points) >= 2 && size(s.points) <= 3 && size(outputs.sections.filter(t, t.id == s.id)) == 1)`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
