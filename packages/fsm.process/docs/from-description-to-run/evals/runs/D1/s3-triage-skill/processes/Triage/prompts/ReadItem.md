Resolve itemNumber to an issue or a PR as the issue-tracker config in repo says; a named PR counts whoever its author is. Record its body, comments, labels, author and dates, and the diff for a PR. Under Prior triage notes, record what earlier notes resolved, their outstanding questions and which of those the reporter has answered, or none. Map labels to canonical roles with labelMapping; return the category it carries, or the one that fits. When it carries more than one state role, report the conflict and list the roles in conflictingRoles.

## What to read

- `repo` (a start parameter, through `read_data`): The project's repository folder, with its issue-tracker config.
- `labelMapping` (a start parameter, through `read_data`): Canonical role name to the tracker's label string; empty when it was not provided.
- the variable `itemNumber` (through `read_data`): The issue's or pull request's number.

## What to produce

- Write the file `item.md`: The full issue or pull request: body, comments, labels, author, dates, the diff for a PR, and prior triage notes. It has the headings `## Request`, `## Comments`, `## Prior triage notes`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `itemKind` through `submit_outputs`: Whether the item is an issue or a pull request. Exactly one of `issue`, `pr`.
- Return the variable `reporter` through `submit_outputs`: The login of the item's author. Plain text.
- Return the variable `category` through `submit_outputs`: The item's category role: the one it carries, else the one that fits, until the maintainer directs one. Exactly one of `bug`, `enhancement`.
- Return the variable `currentState` through `submit_outputs`: The state role the item carries now, or unlabeled. Exactly one of `unlabeled`, `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`.
- Return the variable `conflictingRoles` through `submit_outputs`: The state roles the item carries at once. Plain text.
- Return the variable `hasPriorNotes` through `submit_outputs`: Whether earlier triage notes exist on the item. true or false.
- Return the variable `reporterReplied` through `submit_outputs`: Whether the reporter was active since the last triage notes. true or false.
- Return the variable `event` through `submit_outputs`, one of:
  - `itemRead`: The triager's record of the item passed the check. It needs `item.md`, `itemKind`, `reporter`, `category`, `currentState`, `hasPriorNotes`, `reporterReplied`.
  - `rolesConflict`: The triager found several state roles on the item. It needs `item.md`, `itemKind`, `reporter`, `category`, `conflictingRoles`, `hasPriorNotes`, `reporterReplied`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project issue tracker, holding issues, pull requests, labels and comments. is reached with the `gh` command (Bash). When it cannot be reached, write nothing and return no event.
