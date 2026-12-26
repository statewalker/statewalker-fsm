Read docs/agents/issue-tracker.md and docs/agents/triage-labels.md in the repository. When the mapping of the canonical role names to tracker labels is missing, say so in setupNote and tell the user to run /setup-matt-pocock-skills. Otherwise tell which use the request is: look at one issue or PR (item), move one to a state (item and targetState), show what needs attention, or list the items in one state (targetState). Give item as #<number>, checked against the tracker. targetState is a canonical role name. When it is none of these, say in unclearNote what is unclear.

## What to read

- `request` (a start parameter, through `read_data`): What the maintainer wants, in natural language.
- `repo` (a start parameter, through `read_data`): The project's repository folder, holding the tracker config and the label mapping under docs/agents/.

## What to produce

- Return the variable `item` through `submit_outputs`: The issue or PR, as #<number>. Plain text.
- Return the variable `targetState` through `submit_outputs`: The state role asked for, recommended, then directed. Exactly one of `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`.
- Return the variable `setupNote` through `submit_outputs`: What mapping is missing, telling the user to run /setup-matt-pocock-skills. Plain text.
- Return the variable `unclearNote` through `submit_outputs`: What in the request could not be interpreted. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `triageAsked`: The triager read a request to triage one item. It needs `item`.
  - `overrideAsked`: The triager read a request to move one item to a state. It needs `item`, `targetState`.
  - `attentionAsked`: The triager read a request to show what needs attention.
  - `stateListAsked`: The triager read a request to list the items in a state. It needs `targetState`.
  - `setupNeeded`: The triager found no label mapping. It needs `setupNote`.
  - `notUnderstood`: The triager found no use of triage in the request. It needs `unclearNote`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project's issue tracker: issues, pull requests, labels and comments. is reached with the `gh` command (Bash).
