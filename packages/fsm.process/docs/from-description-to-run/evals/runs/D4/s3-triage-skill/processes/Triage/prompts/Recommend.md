Write `## Where it stands` (what prior triage notes settled, and which outstanding questions the reporter has answered; don't re-ask resolved ones), `## Recommendation` (category and state with the reasoning; an existing implementation makes it an already-implemented wontfix; name any resembling prior rejection) and `## Codebase summary` (brief, saying whether it is already implemented). For a PR, ready-for-agent means an agent takes the next step on the diff and ready-for-human that a human can merge it. Return the two roles.

## What to read

- the file `item.md` (`Read` it): The full issue or PR, and what prior triage notes settled, asked and got answered.
- the variable `itemKind` (through `read_data`): Whether the item is an issue or a PR.
- the variable `currentState` (through `read_data`): The state role the item carries now; none when unlabeled.
- the variable `reporterReplied` (through `read_data`): Whether the reporter was active since the last triage notes.
- the file `findings.md` (`Read` it): What the codebase says about the request: summary, redundancy search and where it looked, resembling prior rejections.

## What to produce

- Write the file `recommendation.md`: The category and state recommendation with reasoning, and the codebase summary. It has the headings `## Where it stands`, `## Recommendation`, `## Codebase summary`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `category` through `submit_outputs`: The item's category role. Exactly one of `bug`, `enhancement`.
- Return the variable `targetState` through `submit_outputs`: The state role asked for, recommended, then directed. Exactly one of `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`.
- Return the variable `event` through `submit_outputs`, one of:
  - `recommended`: The triager's recommendation passed the check. It needs `recommendation.md`, `category`, `targetState`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
