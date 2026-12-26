When outOfScopePath is set, save out-of-scope.md at that path in the repository. When comment.md exists, post it on the item unchanged and return its URL in commentUrl; else return none. Map category and targetState to labels with docs/agents/triage-labels.md, add them and remove every other triage role label. Read the item back and return in appliedLabels the triage role labels it now carries. Do not close it.

## What to read

- `repo` (a start parameter, through `read_data`): The project's repository folder, holding the tracker config and the label mapping under docs/agents/.
- the variable `item` (through `read_data`): The issue or PR, as #<number>.
- the variable `itemKind` (through `read_data`): Whether the item is an issue or a PR.
- the variable `category` (through `read_data`): The item's category role.
- the variable `targetState` (through `read_data`): The state role asked for, recommended, then directed. It may be absent: then go on without it.
- the file `comment.md` (`Read` it): The comment to post on the item, starting with the AI disclaimer. It may be absent: then go on without it.
- the file `out-of-scope.md` (`Read` it): The whole text of the knowledge base file for the rejected enhancement. It may be absent: then go on without it.
- the variable `outOfScopePath` (through `read_data`): The knowledge base file's path in the repository, .out-of-scope/<concept>.md. It may be absent: then go on without it.

## What to produce

- Return the variable `appliedLabels` through `submit_outputs`: The triage role labels the item carries after the change: its category and its state. A JSON list of strings.
- Return the variable `commentUrl` through `submit_outputs`: The posted comment's URL; none when there was no comment to post. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `applied`: The tracker's labels passed the check. It needs `appliedLabels`, `commentUrl`. The run checks: `size(outputs.appliedLabels) == 2`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project's issue tracker: issues, pull requests, labels and comments. is reached with the `gh` command (Bash).
