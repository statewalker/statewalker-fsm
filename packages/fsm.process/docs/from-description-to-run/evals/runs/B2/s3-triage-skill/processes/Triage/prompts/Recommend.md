Read `item.md` and `context.md`, and recommend one category role and one state role to the maintainer, who decides.

- `bug`: something is broken. `enhancement`: a new feature or an improvement.
- `needs-info`: the reporter has to answer something first. `ready-for-agent`: fully specified, an agent can do it unattended (for a PR: an agent should take the next step on the diff). `ready-for-human`: it needs a human to implement it (for a PR: a human can merge it). `wontfix`: it will not be actioned. `needs-triage`: it cannot be settled yet.

When `alreadyAt` is not empty, the request is already implemented: recommend `wontfix`, `already-implemented`. When `resembles` names an earlier rejection, tell the maintainer so and weigh it.

Write `recommendation.md`, short enough to read in a minute:

- `## Recommendation`: the category and the state, with your reasoning;
- `## Since the last triage`, only when `context.md` reports prior triage notes: what the reporter has answered, what is still open;
- `## Codebase`: a brief summary relevant to the request, saying whether it is already implemented and where you looked, and naming any earlier rejection that resembles it.

Return `recommendedCategory`, `recommendedState`, `recommendedWontfixWhy` (`already-implemented` or `rejected` when you recommend `wontfix`, else an empty string), `recommendedWhy` (your reason for the state in one or two sentences) and `event`: `recommended`.
