Resolve itemRef to an issue or a PR per the issue-tracker config in repo; a PR named explicitly is triaged whoever its author is. Read its body, comments, labels, author and dates, and a PR's diff, and write them to item.md. Under Prior triage notes give what earlier triage notes resolved, their outstanding questions and whether the reporter has answered each, or that there are none. Return itemKind; category (its category label, else your reading of it); reporterReplied (the reporter wrote since the last triage notes); currentState (its state role, or `unlabeled`). When it carries several state roles, return them in conflictingStates.

## What to read

- `repo` (a start parameter, through `read_data`): The folder of the project's repository, holding the issue-tracker config, the glossary, the ADRs and .out-of-scope/.
- the variable `itemRef` (through `read_data`): The issue or PR, such as #42.
- the variable `labels` (through `read_data`): Each canonical role name with its label string in the tracker.

## What to produce

- Write the file `item.md`: The full issue or PR, and what its prior triage notes resolved and still ask. It has the headings `## Item`, `## Prior triage notes`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `itemKind` through `submit_outputs`: Whether the item is an issue or a PR. Exactly one of `issue`, `pr`.
- Return the variable `category` through `submit_outputs`: The item's category role. Exactly one of `bug`, `enhancement`.
- Return the variable `currentState` through `submit_outputs`: The state role the item carries now. Exactly one of `unlabeled`, `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`.
- Return the variable `conflictingStates` through `submit_outputs`: The state roles the item carries, when they conflict. Plain text.
- Return the variable `reporterReplied` through `submit_outputs`: Whether the reporter wrote since the last triage notes. true or false.
- Return the variable `event` through `submit_outputs`, one of:
  - `itemRead`: The item carries at most one state role. It needs `item.md`, `itemKind`, `category`, `currentState`, `reporterReplied`.
  - `stateConflict`: The item carries conflicting state roles. It needs `item.md`, `itemKind`, `category`, `conflictingStates`, `reporterReplied`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project's issue tracker, reached with the CLI its config names (gh). is reached with the `gh` command (Bash).
