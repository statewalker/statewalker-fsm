From the subject, the audience and the questions, return reportTitle and sections: exactly one section per question, in the questions' order. Number the ids "1", "2", … in that order; copy the question; give a heading and two or three bullet points of what the section will say. When outlineComments is set, revise the outline you proposed (reportTitle, sections) to meet each comment and keep the rest.

## What to read

- the variable `subject` (through `read_data`): The report's subject.
- the variable `audience` (through `read_data`): Who the report is for.
- the variable `questions` (through `read_data`): The one to eight questions the report must answer, in order.
- the variable `outlineComments` (through `read_data`): The requester's comments on the outline sent back. It may be absent: then go on without it.
- the variable `reportTitle` (through `read_data`): The report's title. It may be absent: then go on without it.
- the variable `sections` (through `read_data`): The outline's sections in order, one per question: id (its number, "1", "2", …), question, heading, and two or three bullet points of what it will say. It may be absent: then go on without it.

## What to produce

- Return the variable `reportTitle` through `submit_outputs`: The report's title. Plain text.
- Return the variable `sections` through `submit_outputs`: The outline's sections in order, one per question: id (its number, "1", "2", …), question, heading, and two or three bullet points of what it will say. A JSON list of objects with `id`, `question`, `heading`, `points`.
- Return the variable `event` through `submit_outputs`, one of:
  - `proposed`: The assistant's outline passed the check. It needs `reportTitle`, `sections`. The run checks: `(!has(vars.questions) || size(outputs.sections) == size(vars.questions)) && outputs.sections.all(s, trim(s.heading) != "" && size(s.points) >= 2 && size(s.points) <= 3 && s.id in ["1", "2", "3", "4", "5", "6", "7", "8"] && outputs.sections.filter(t, t.id == s.id).size() == 1)`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
