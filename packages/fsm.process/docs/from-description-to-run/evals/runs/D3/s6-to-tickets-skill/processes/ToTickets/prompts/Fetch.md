Fetch the reference: a path is a file in the repository, an issue number or URL is read from the tracker as trackerDoc says, any other URL from the web. Copy its full body and every comment, unabridged, into source.md. Return in sourceIssue the issue's identifier when the reference is an issue on the tracker, else `none`. When the reference cannot be read, return in fetchNote where you looked and what came back.

## What to read

- `reference` (a start parameter, through `read_data`): A spec path, an issue number or a URL the user passed; empty when none.
- `repository` (a start parameter, through `read_data`): The path of the project's repository.
- `trackerDoc` (a start parameter, through `read_data`): How to work with the configured tracker: its operations.

## What to produce

- Write the file `source.md`: The source of the work: the reference's full body and comments, or the conversation context. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `sourceIssue` through `submit_outputs`: The source issue's identifier, or `none` when the reference is not an issue. Plain text.
- Return the variable `fetchNote` through `submit_outputs`: Where the agent looked for a reference it could not read. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `fetched`: The agent's copy of the reference passed the check. It needs `source.md`, `sourceIssue`.
  - `referenceUnreadable`: The agent found nothing readable at the reference. It needs `fetchNote`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The configured issue tracker. is reached with the `gh` command (Bash).
