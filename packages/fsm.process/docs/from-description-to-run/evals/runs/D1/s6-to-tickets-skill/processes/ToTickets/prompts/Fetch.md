Fetch sourceReference: a path is a file (in the repository unless absolute); an issue number or URL is read with the tracker's CLI, as the tracker doc says; any other URL is fetched. Return its full body and every comment in referenceText, unabridged. When it is an issue, return in sourceIssue the identifier the tracker uses for it, else an empty text. When it cannot be read, say why in fetchProblem.

## What to read

- `repository` (a start parameter, through `read_data`): The path of the project's repository.
- `tracker` (a start parameter, through `read_data`): The configured tracker: local for local files, else the name of the issue tracker (github, linear); empty when not set up.
- `trackerDoc` (a start parameter, through `read_data`): The path in the repository of the tracker doc, which gives the tracker's operations; empty when there is none.
- the variable `sourceReference` (through `read_data`): The reference to fetch: the one passed, or the one the user gave in its place.

## What to produce

- Return the variable `referenceText` through `submit_outputs`: The full body and comments of the reference the user passed. Plain text.
- Return the variable `sourceIssue` through `submit_outputs`: The existing issue the work comes from, as the tracker names it; empty when the source is not an issue. Plain text.
- Return the variable `fetchProblem` through `submit_outputs`: Why the reference could not be fetched. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `fetched`: The planner fetched the reference. It needs `referenceText`. The run checks: `has(outputs.sourceIssue)`.
  - `unreadable`: The planner could not read the reference. It needs `fetchProblem`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The configured issue tracker and the project repository the agent works in. is reached with the `gh` command (Bash), on the resource the start parameter `repository` names. When it cannot be reached, write nothing and return no event.
