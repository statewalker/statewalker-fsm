Recommend a category role (`bug`: something is broken; `enhancement`: a new feature or improvement) and a state role for the item, from `context.md`:

- `needs-triage`: the maintainer needs to evaluate it further.
- `needs-info`: we are waiting on the reporter for more information.
- `ready-for-agent`: fully specified, ready for an AFK agent (for a PR: an agent should take the next step on the diff).
- `ready-for-human`: needs a human implementation (for a PR: ready for a human to merge).
- `wontfix`: will not be actioned (already implemented, or rejected).

When `keptState` is set, the maintainer resolved a state-role conflict: the item is in that state now. When `context.md` has prior triage notes, present the updated picture: what the reporter has answered, and do not count resolved questions as open.

Write `recommendation.md` with `## Recommendation` (the category, the state and your reasoning) and `## Codebase` (a brief summary of the code relevant to the request, including whether it is already implemented, and any prior rejection).

Return `category` (`bug` or `enhancement`), `state` (one of the five, exactly as written above) and `needsGrilling` (`true` when the request needs fleshing out before anyone can act on it, else `false`).
