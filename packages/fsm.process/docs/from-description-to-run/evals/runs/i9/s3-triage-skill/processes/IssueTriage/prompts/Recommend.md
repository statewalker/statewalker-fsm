Using `context.md`, recommend to the maintainer a category (`bug`: something is broken; `enhancement`: a new feature or improvement) and a state:

- `needs-triage`: the maintainer still needs to evaluate it;
- `needs-info`: we are waiting on the reporter for more information;
- `ready-for-agent`: fully specified, ready for an AFK agent;
- `ready-for-human`: needs a human (judgment calls, external access, design decisions, manual testing);
- `wontfix`: will not be actioned (already implemented, or rejected).

For a pull request the states read against the attached code: `ready-for-agent` means an agent should take the next step on the diff; `ready-for-human` means it is ready for a human to merge.

If the maintainer resolved a role conflict (`conflictChoice`), start from that state.

Write `recommendation.md` with `## Recommendation` (the category and state with your reasoning) and `## Codebase` (a brief summary of the code relevant to the request, saying whether it is already implemented). When `priorNotes` is true, add `## Since the last triage`: an updated picture of what the reporter has answered since the last notes and what is still open.

Return the variables `recCategory` (`bug` or `enhancement`), `recState` (one of the five states) and `needsGrilling` (true when the request needs fleshing out before anyone can act on it).
