Resolve the number to an issue or a PR per the tracker config. Save its body, comments, labels, author and dates, and a PR's diff, in item.md. Return the state role it carries (unlabeled when none), its category role (when it has none, the one its text reads as), and whether the reporter was active since the last triage notes (false without notes). When it carries more than one state role, claim conflicting and name them in conflict.

## What to read

- `repo` (a start parameter, through `read_data`): The project repository's folder, where the tracker's commands run.
- the variable `itemNumber` (through `read_data`): The issue's or pull request's number.
- the variable `labelMap` (through `read_data`): The tracker's label for each canonical role, one `role: label` per line.

## What to produce

- Write the file `item.md`: The full issue or PR: body, comments, labels, author, dates and, for a PR, the diff. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `itemKind` through `submit_outputs`: Whether the item is an issue or a pull request. Exactly one of `issue`, `pr`.
- Return the variable `currentState` through `submit_outputs`: The state role the item carries now. Exactly one of `unlabeled`, `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`.
- Return the variable `category` through `submit_outputs`: The item's category role. Exactly one of `bug`, `enhancement`.
- Return the variable `reporterReplied` through `submit_outputs`: Whether the reporter was active since the last triage notes. true or false.
- Return the variable `conflict` through `submit_outputs`: The conflicting state roles the item carries. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `itemRead`: The triager read the item and its roles. It needs `item.md`, `itemKind`, `currentState`, `category`, `reporterReplied`.
  - `conflicting`: The triager found conflicting state roles on the item. It needs `item.md`, `itemKind`, `category`, `reporterReplied`, `conflict`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project issue tracker, reached with the gh CLI from the repository. is reached with the `gh` command (Bash).
