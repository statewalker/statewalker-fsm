Read the issue-tracker config and the label mapping in repo (docs/agents/). Return labels: each canonical role name with its label string. When no mapping is provided, say in reply to run `/setup-matt-pocock-skills`. Then interpret request: what needs attention; what is in one state (return state); one issue or PR to look at (itemAsked: return itemRef, such as #42, and mode triage); or a move of one to a state (itemAsked: return itemRef, mode override and state). When it is none of these, say in reply what you can do.

## What to read

- `request` (a start parameter, through `read_data`): What the maintainer wants, in natural language.
- `repo` (a start parameter, through `read_data`): The folder of the project's repository, holding the issue-tracker config, the glossary, the ADRs and .out-of-scope/.

## What to produce

- Return the variable `labels` through `submit_outputs`: Each canonical role name with its label string in the tracker. A JSON object with `bug`, `enhancement`, `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`.
- Return the variable `itemRef` through `submit_outputs`: The issue or PR, such as #42. Plain text.
- Return the variable `state` through `submit_outputs`: The state role to move the item to (or the state a list is asked for). Exactly one of `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`.
- Return the variable `reply` through `submit_outputs`: What the maintainer is told when the request cannot be served. Plain text.
- Return the variable `mode` through `submit_outputs`: Whether the item is triaged in full or moved directly. Exactly one of `triage`, `override`.
- Return the variable `event` through `submit_outputs`, one of:
  - `itemAsked`: The request names an item of the tracker. It needs `labels`, `itemRef`, `mode`. The run checks: `outputs.mode != "override" || has(outputs.state)`.
  - `attentionAsked`: The request asks what needs attention. It needs `labels`.
  - `listAsked`: The request asks which items are in one state. It needs `labels`, `state`.
  - `setupNeeded`: The repository provides no label mapping. It needs `reply`. The run checks: `outputs.reply.contains("/setup-matt-pocock-skills")`.
  - `notUnderstood`: The request matches nothing triage does. It needs `reply`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
