Resolve the item to an issue or PR per docs/agents/issue-tracker.md; a named PR is read whoever its author is. Read its body, comments, labels, author and dates, and for a PR its diff. Write item.md: `## Request` (body, author, dates, labels, and the diff for a PR), `## Discussion` (the comments), `## Prior triage notes` (what they established, their outstanding questions, and which the reporter has answered; None when there are none). Return category from its label, else as the content reads; currentState as the canonical role, none when it has no state label; reporterReplied. When it carries several state roles, name them in conflictingStates.

## What to read

- `repo` (a start parameter, through `read_data`): The project's repository folder, holding the tracker config and the label mapping under docs/agents/.
- the variable `item` (through `read_data`): The issue or PR, as #<number>.

## What to produce

- Write the file `item.md`: The full issue or PR, and what prior triage notes settled, asked and got answered. It has the headings `## Request`, `## Discussion`, `## Prior triage notes`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `itemKind` through `submit_outputs`: Whether the item is an issue or a PR. Exactly one of `issue`, `pr`.
- Return the variable `category` through `submit_outputs`: The item's category role. Exactly one of `bug`, `enhancement`.
- Return the variable `currentState` through `submit_outputs`: The state role the item carries now; none when unlabeled. Exactly one of `none`, `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`.
- Return the variable `reporterReplied` through `submit_outputs`: Whether the reporter was active since the last triage notes. true or false.
- Return the variable `conflictingStates` through `submit_outputs`: The conflicting state roles the item carries. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `read`: The triager read an item with at most one state role. It needs `item.md`, `itemKind`, `category`, `currentState`, `reporterReplied`.
  - `rolesConflict`: The triager found conflicting state roles on the item. It needs `item.md`, `itemKind`, `category`, `reporterReplied`, `conflictingStates`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project's issue tracker: issues, pull requests, labels and comments. is reached with the `gh` command (Bash).
