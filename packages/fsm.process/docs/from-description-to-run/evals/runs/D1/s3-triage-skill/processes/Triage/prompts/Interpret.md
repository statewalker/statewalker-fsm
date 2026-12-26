Read the request. Classify it: asking what needs attention; asking to list items by role or other terms ("What's ready for agents to pick up?"); naming one issue or PR to look at (return its number in itemNumber); or naming one to move to a state (return itemNumber and the canonical state in targetState). A request that is none of these is not understood.

## What to read

- `request` (a start parameter, through `read_data`): What the maintainer wants, in natural language.
- `repo` (a start parameter, through `read_data`): The project's repository folder, with its issue-tracker config.
- `labelMapping` (a start parameter, through `read_data`): Canonical role name to the tracker's label string; empty when it was not provided.

## What to produce

- Return the variable `itemNumber` through `submit_outputs`: The issue's or pull request's number. A whole number.
- Return the variable `targetState` through `submit_outputs`: The state role the maintainer directs. Exactly one of `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`.
- Return the variable `event` through `submit_outputs`, one of:
  - `itemNamed`: The triager found one item to triage in the request. It needs `itemNumber`.
  - `attentionAsked`: The triager read the request as asking what needs attention.
  - `queryAsked`: The triager read the request as a query for a list of items.
  - `moveAsked`: The triager found an item and the state to move it to in the request. It needs `itemNumber`, `targetState`. The run checks: `outputs.itemNumber >= 1 && outputs.targetState in ["needs-triage", "needs-info", "ready-for-agent", "ready-for-human", "wontfix"]`.
  - `notUnderstood`: The triager found no triage work in the request.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
