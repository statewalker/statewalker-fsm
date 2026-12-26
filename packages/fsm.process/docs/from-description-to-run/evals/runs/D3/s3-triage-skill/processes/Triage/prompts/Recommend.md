From item.md and findings.md recommend one category and one state role. Write recommendation.md: the recommendation with its reasoning, a brief summary of the relevant codebase including whether the request is already implemented (then recommend wontfix), any similar prior rejection and, when there are prior triage notes, the updated picture without re-asking resolved questions. For a PR read the states against the attached code: ready-for-agent means an agent takes the next step on the diff, ready-for-human that a human can merge it.

## What to read

- the file `item.md` (`Read` it): The full item: body, comments, labels, author, dates and, for a PR, the diff.
- the variable `itemKind` (through `read_data`): Whether the item is an issue or a PR.
- the file `findings.md` (`Read` it): What the codebase and earlier triage say of the request.
- the variable `currentState` (through `read_data`): The state role the item is in, or unlabeled.

## What to produce

- Write the file `recommendation.md`: The recommended category and state with the reasoning and a brief codebase summary. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `category` through `submit_outputs`: The category role of the item. Exactly one of `bug`, `enhancement`.
- Return the variable `targetState` through `submit_outputs`: The state role the item is to get. Exactly one of `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`.
- Return the variable `event` through `submit_outputs`, one of:
  - `recommended`: The agent's recommendation passed the check. It needs `recommendation.md`, `category`, `targetState`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
