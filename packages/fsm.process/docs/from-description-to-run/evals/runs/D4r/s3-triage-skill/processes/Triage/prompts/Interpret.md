Read the tracker config and the triage label mapping under the repository's docs/agents/. When no mapping is given, claim mappingMissing with a notice telling the maintainer to run `/setup-matt-pocock-skills`. Then read the request: a named issue or PR to look at, a move of an item to a state, what needs attention, or another question listing items by role. For a move, return the target state in target; a move to wontfix is wontfix-rejected unless the request says it is already implemented. When the request is none of these, say so in notice.

## What to read

- `request` (a start parameter, through `read_data`): What the maintainer wants, in natural language.
- `repo` (a start parameter, through `read_data`): The project repository's folder, where the tracker's commands run.

## What to produce

- Return the variable `labelMap` through `submit_outputs`: The tracker's label for each canonical role, one `role: label` per line. Plain text.
- Return the variable `itemNumber` through `submit_outputs`: The issue's or pull request's number. A whole number.
- Return the variable `target` through `submit_outputs`: The state the maintainer asks to move the item to. Exactly one of `ready-for-agent`, `ready-for-human`, `needs-info`, `needs-triage`, `wontfix-implemented`, `wontfix-rejected`.
- Return the variable `notice` through `submit_outputs`: What the maintainer is told when the request cannot be acted on. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `itemNamed`: The triager read a request to look at one item. It needs `labelMap`, `itemNumber`.
  - `overrideAsked`: The triager read a request to move one item to a state. It needs `labelMap`, `itemNumber`, `target`.
  - `attentionAsked`: The triager read a request for what needs attention. It needs `labelMap`.
  - `listAsked`: The triager read a question listing items by role. It needs `labelMap`.
  - `setupNeeded`: The triager found no label mapping. It needs `notice`.
  - `notMatched`: The triager found no triage act in the request. It needs `notice`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
