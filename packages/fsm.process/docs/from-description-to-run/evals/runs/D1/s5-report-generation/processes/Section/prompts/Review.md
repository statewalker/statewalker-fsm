Read section.md. Check that it covers each of its points and suits the audience; when changes is not empty, take the requester's changes into account. Accept it, or list in reviewNotes each thing to fix, one per line.

## What to read

- `heading` (a start parameter, through `read_data`): The section's heading.
- `points` (a start parameter, through `read_data`): The bullet points of what the section will say.
- `audience` (a start parameter, through `read_data`): Who the report is for.
- `changes` (a start parameter, through `read_data`): The changes the requester asked for; empty at the first writing.
- the file `section.md` (`Read` it): The section's text, without its heading.

## What to produce

- Return the variable `reviewNotes` through `submit_outputs`: What the reviewer asks the writer to fix, one item per line. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `reviewPassed`: The reviewer accepted the section.
  - `fixesNeeded`: The reviewer listed what to fix. It needs `reviewNotes`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
