Read `context.md`, and `implementedAt`, `currentCategory` and `fromState` with `read_data`. Recommend to the maintainer one category role and one state role for the item. Use only what `context.md` holds.

Categories: `bug` (something is broken), `enhancement` (new feature or improvement).

States (`suggestedState`):

- `needs-triage`: the maintainer needs to evaluate further.
- `needs-info`: waiting on the reporter for more information.
- `ready-for-agent`: fully specified, ready for an agent working alone. For a PR: an agent takes the next step on the diff.
- `ready-for-human`: needs human implementation. For a PR: ready for a human to merge.
- `wontfix-implemented`: the change already exists. Choose it exactly when `implementedAt` names a place.
- `wontfix-rejected`: will not be actioned, for instance because it was rejected before.

Write `recommendation.md`, on every visit (read an existing one first), with exactly these headings:

```markdown
## Recommendation
## Reasoning
## Codebase summary
```

- Recommendation: the category and the state, in one line.
- Reasoning: why. When there are prior triage notes, first the updated picture: what was asked, what the reporter has answered, what is still open. Name every prior rejection that resembles the request.
- Codebase summary: brief, only what is relevant to the request, saying whether it is already implemented.

Return through `submit_outputs`: `suggestedCategory`, `suggestedState`, and `event`: `recommended`.
