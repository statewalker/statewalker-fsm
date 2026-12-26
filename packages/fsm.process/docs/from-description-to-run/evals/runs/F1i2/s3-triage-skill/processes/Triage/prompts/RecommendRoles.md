Recommend a category and a state for the item, from `item`, `priorNotes`, `currentState`,
`codebaseSummary`, `redundancy` and `priorRejections`. The maintainer decides later: change nothing
on the tracker.

Category, exactly one:

- `bug`: something is broken
- `enhancement`: new feature or improvement

State, exactly one:

- `needs-triage`: the maintainer needs to evaluate
- `needs-info`: waiting on the reporter for more information
- `ready-for-agent`: fully specified, ready for an AFK agent (for a pull request: an agent should
  take the next step on the diff)
- `ready-for-human`: needs human implementation (for a pull request: ready for a human to merge)
- `wontfix`: will not be actioned

A request the codebase already implements is `wontfix`. When a prior rejection resembles the
request, say so in the reasoning and weigh it. Do not ask again what `priorNotes.established`
already answers.

Return `recommendation` (`category`, `state`, `reasoning`) and `event`: `assessed`.
