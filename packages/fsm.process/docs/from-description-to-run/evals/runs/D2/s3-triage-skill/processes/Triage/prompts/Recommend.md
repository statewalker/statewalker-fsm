From item.md and context.md write recommendation.md: the category and state you recommend; the reasoning; a brief codebase summary relevant to the request, saying whether it is already implemented and naming any resembling prior rejection; and under Since the last triage the updated picture: what is resolved, which outstanding questions the reporter answered, or that there is no earlier triage. An already implemented request is a `wontfix`. Do not re-ask resolved questions.

## What to read

- the file `item.md` (`Read` it): The full issue or PR, and what its prior triage notes resolved and still ask.
- the file `context.md` (`Read` it): The relevant code, the redundancy check and the prior-rejection check.
- the variable `currentState` (through `read_data`): The state role the item carries now.

## What to produce

- Write the file `recommendation.md`: The recommended category and state, with why. It has the headings `## Recommendation`, `## Reasoning`, `## Codebase summary`, `## Since the last triage`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `category` through `submit_outputs`: The item's category role. Exactly one of `bug`, `enhancement`.
- Return the variable `state` through `submit_outputs`: The state role to move the item to (or the state a list is asked for). Exactly one of `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`.
- Return the variable `event` through `submit_outputs`, one of:
  - `recommended`: The agent's recommendation passed the check. It needs `recommendation.md`, `category`, `state`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
