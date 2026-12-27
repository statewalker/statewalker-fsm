Read draft and check that it covers each bullet point and suits the audience; when changes is not empty, also that the changes concerning this section are made. Accept it, or list in reviewNotes each thing to fix, one per line.

## What to read

- `heading` (a start parameter, through `read_data`): The section's heading.
- `bullets` (a start parameter, through `read_data`): The two or three points the section makes.
- `audience` (a start parameter, through `read_data`): Who the report is for.
- `changes` (a start parameter, through `read_data`): The changes the requester asked for in the named sections; empty when the section is first written.
- the variable `draft` (through `read_data`): The section's text, without its heading.

## What to produce

- Return the variable `reviewNotes` through `submit_outputs`: What the reviewer asks the writer to fix, one item per line. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `reviewAccepted`: The reviewer accepted the section.
  - `fixesNeeded`: The reviewer listed what to fix. It needs `reviewNotes`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
