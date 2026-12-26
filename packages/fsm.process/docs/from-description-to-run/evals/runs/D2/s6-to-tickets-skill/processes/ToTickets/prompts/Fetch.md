Fetch reference: a spec path is a file in repository, an issue number or URL is an issue of trackerRepo on tracker. Copy its full body and every comment into source.md. For an issue, return its identifier (`#42`) in parentIssue. When it cannot be found or read, say in fetchNote where you looked. Change nothing on the tracker.

## What to read

- `reference` (a start parameter, through `read_data`): A spec path, an issue number or URL; empty when none is passed.
- `repository` (a start parameter, through `read_data`): The path of the codebase.
- `trackerRepo` (a start parameter, through `read_data`): The repository or project of the real tracker the issues go to.
- `tracker` (a start parameter, through `read_data`): The configured tracker: `local` for local files, or a real tracker's name (github, linear); empty when none was provided.

## What to produce

- Write the file `source.md`: The reference's full body and comments, or the conversation when no reference was passed. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `parentIssue` through `submit_outputs`: The existing issue the work comes from, when the reference is one. Plain text.
- Return the variable `fetchNote` through `submit_outputs`: Where a reference that could not be found was looked for. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `issueFetched`: The agent fetched an existing issue into source.md. It needs `source.md`, `parentIssue`.
  - `documentFetched`: The agent fetched a document that is not an issue into source.md. It needs `source.md`.
  - `referenceNotFound`: The agent could not find the reference. It needs `fetchNote`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The configured issue tracker. is reached with the `gh` command (Bash).
