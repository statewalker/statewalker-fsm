Read section.md and check that it says what each of the points announces and suits the audience. Accept it, or list in reviewNotes each thing to fix, one per line.

## What to read

- `heading` (a start parameter, through `read_data`): The section's heading.
- `points` (a start parameter, through `read_data`): The bullet points of what the section says.
- `audience` (a start parameter, through `read_data`): Who the report is for.
- the file `section.md` (`Read` it): The section's text, without its heading.

## What to produce

- Return the variable `reviewNotes` through `submit_outputs`: What the reviewer asks the writer to fix, one item per line. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `sectionPassed`: The reviewer accepted the section.
  - `fixesNeeded`: The reviewer listed what to fix. It needs `reviewNotes`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
