Fetch the reference: an issue number or issue URL from the tracker (docs/agents/issue-tracker.md in the repository says how), a path from the repository, any other URL from the web. Return its full body and every comment in sourceText, unabridged. For an issue, return its identifier on the tracker in sourceIssue. When nothing is there, say in fetchNote where you looked. Change nothing on the tracker.

## What to read

- `reference` (a start parameter, through `read_data`): The spec path, issue number or URL the user passed; empty when none.
- `repository` (a start parameter, through `read_data`): The folder of the project's repository.

## What to produce

- Return the variable `sourceText` through `submit_outputs`: The referenced spec or issue: its full body and comments. Plain text.
- Return the variable `sourceIssue` through `submit_outputs`: The identifier of the existing issue the work comes from, on the tracker. Plain text.
- Return the variable `fetchNote` through `submit_outputs`: Where the reference was looked for and what was found instead. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `issueFetched`: The planner's copy of the issue passed the check. It needs `sourceText`, `sourceIssue`.
  - `documentFetched`: The planner's copy of the document passed the check. It needs `sourceText`.
  - `referenceNotFound`: The planner found nothing at the reference. It needs `fetchNote`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The configured issue tracker (GitHub, through its gh command). is reached with the `gh` command (Bash).
