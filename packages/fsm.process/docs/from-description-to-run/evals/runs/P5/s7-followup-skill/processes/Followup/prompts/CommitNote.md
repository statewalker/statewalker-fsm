Copy note.md, unchanged, into its subject's handoffs/ folder in the processRepo checkout, commit it on the session branch and push it to the session's root pull request. Return the note's address.

## What to read

- `branch` (a start parameter, through `read_data`): The session branch: the one branch name every lane uses in its repository.
- `processRepo` (a start parameter, through `read_data`): The checkout of the root project, holding docs/projects.md, docs/process/ and docs/agents/.
- the file `note.md` (`Read` it): The handoff note.

## What to produce

- Return the variable `noteUrl` through `submit_outputs`: The address of the committed note. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `noteCommitted`: The session committed the note. It needs `noteUrl`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The issue trackers, pull requests and CI of the repositories, reached with gh. is reached with the `gh` command (Bash).
