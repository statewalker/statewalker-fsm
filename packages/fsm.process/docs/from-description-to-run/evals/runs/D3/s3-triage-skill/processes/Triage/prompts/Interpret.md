Read the request and claim what it asks: a look at one issue or PR (return itemRef as #<number>); moving one item to a named state (return itemRef and requestedState, a canonical state role); what needs attention; what is ready for agents. Claim notUnderstood when it asks none of these.

## What to read

- `request` (a start parameter, through `read_data`): What the maintainer wants, in natural language.

## What to produce

- Return the variable `itemRef` through `submit_outputs`: The issue or PR to triage, as #<number>. Plain text.
- Return the variable `requestedState` through `submit_outputs`: The state role a quick move names. Exactly one of `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`.
- Return the variable `event` through `submit_outputs`, one of:
  - `triageAsked`: The agent read a request to triage one item. It needs `itemRef`.
  - `moveAsked`: The agent read a request to move one item to a state. It needs `itemRef`, `requestedState`.
  - `attentionAsked`: The agent read a request for what needs attention.
  - `readyAsked`: The agent read a request for what agents can pick up.
  - `notUnderstood`: The agent found no triage work in the request.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
