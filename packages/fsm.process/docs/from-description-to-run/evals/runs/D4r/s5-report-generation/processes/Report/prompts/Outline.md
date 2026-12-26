Propose a title and one section per line of questions, in a sensible reading order. Give each section: id (its own short kebab-case name), question (the line it answers, copied word for word), heading (different for each section), and bullets (two or three points of what the section will say). When outlineComments is set, revise the title and sections it comments on and keep the rest.

## What to read

- the variable `subject` (through `read_data`): The report's subject.
- the variable `audience` (through `read_data`): Who the report is for.
- the variable `questions` (through `read_data`): The questions the report must answer, one per line.
- the variable `title` (through `read_data`): The report's title. It may be absent: then go on without it.
- the variable `sections` (through `read_data`): The outline's sections in order: id (kebab-case, unique), the question it answers, heading, two or three bullet points. It may be absent: then go on without it.
- the variable `outlineComments` (through `read_data`): The requester's comments on the outline sent back. It may be absent: then go on without it.

## What to produce

- Return the variable `title` through `submit_outputs`: The report's title. Plain text.
- Return the variable `sections` through `submit_outputs`: The outline's sections in order: id (kebab-case, unique), the question it answers, heading, two or three bullet points. A JSON list of objects with `id`, `question`, `heading`, `bullets`.
- Return the variable `event` through `submit_outputs`, one of:
  - `outlined`: The assistant's outline passed the check. It needs `title`, `sections`. The run checks: `size(outputs.sections) == size(lines(vars.questions).filter(q, trim(q) != "")) && lines(vars.questions).filter(q, trim(q) != "").all(q, outputs.sections.exists(s, normalize(s.question) == normalize(q))) && outputs.sections.all(s, s.id != "" && s.id == slug(s.id) && trim(s.heading) != "" && size(s.bullets) >= 2 && size(s.bullets) <= 3 && size(outputs.sections.filter(t, t.id == s.id || normalize(t.heading) == normalize(s.heading))) == 1)`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
