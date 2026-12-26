Read section.md and check that it covers each of the bullets and suits the audience; when changes is not empty, take the requested changes that concern this section into account. Accept it, or list in reviewNotes each thing to fix, one per line. The missing heading is intended.

## What to read

- `heading` (a start parameter, through `read_data`): The section's heading.
- `bullets` (a start parameter, through `read_data`): What the section will say.
- `audience` (a start parameter, through `read_data`): Who the report is for.
- `changes` (a start parameter, through `read_data`): The changes the requester asks for in the sections being written again; empty the first time.
- the file `section.md` (`Read` it): The section's text, without its heading.

## What to produce

- Return the variable `reviewNotes` through `submit_outputs`: What the reviewer asks to fix, one item per line. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `accepted`: The reviewer accepted the section.
  - `fixesNeeded`: The reviewer listed what to fix. It needs `reviewNotes`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
