Write the section named by heading: say what each of its bullet points announces, for the audience. Return the whole text in draft: the text only, without the section's heading; any heading inside it is ### or deeper. When changes is not empty, start from this section's text in currentReport and make the changes that concern this section. When reviewNotes is set, read draft and revise it to fix each note, keeping what the notes do not name.

## What to read

- `heading` (a start parameter, through `read_data`): The section's heading.
- `bullets` (a start parameter, through `read_data`): The two or three points the section makes.
- `subject` (a start parameter, through `read_data`): The report's subject.
- `audience` (a start parameter, through `read_data`): Who the report is for.
- `changes` (a start parameter, through `read_data`): The changes the requester asked for in the named sections; empty when the section is first written.
- `currentReport` (a start parameter, through `read_data`): The report as last assembled, holding the section to change; empty when the section is first written.
- the variable `reviewNotes` (through `read_data`): What the reviewer asks the writer to fix, one item per line. It may be absent: then go on without it.
- the variable `draft` (through `read_data`): The section's text, without its heading. It may be absent: then go on without it.

## What to produce

- Return the variable `draft` through `submit_outputs`: The section's text, without its heading. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `drafted`: The writer's draft passed the check. It needs `draft`. The run checks: `!hasHeading(outputs.draft, params.heading)`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
