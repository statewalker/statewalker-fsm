Read `findings.md` and recommend what to do with the item. Nothing is changed yet: the maintainer
decides after reading you.

Choose a category, `bug` (something is broken) or `enhancement` (a new feature or an improvement),
and a state:

- `needs-triage`: the maintainer still needs to evaluate it.
- `needs-info`: it waits on the reporter for more information.
- `ready-for-agent`: fully specified, an agent can take it without a person; for a PR, an agent takes
  the next step on the diff.
- `ready-for-human`: it needs a human to implement it; for a PR, a human can merge it.
- `wontfix`: it will not be actioned. Say why in `recWhy`: `already-implemented` or `rejected`.

When `implementedAt` is not empty, the change exists already: recommend `wontfix`, `recWhy`
`already-implemented`.

Write `recommendation.md`, short enough to read in a minute:

- `## Recommendation`: the category and the state, with your reasoning. When the item was triaged
  before, open with the updated picture: what is settled, what the reporter answered since, what is
  still open. Name the path of every file in `priorRejections` and say how it resembles this request.
- `## Codebase`: a brief summary of the code relevant to the request, saying whether the change is
  already implemented; when it is, quote `implementedAt` word for word.

Return `recCategory`, `recState`, `recWhy` (for `wontfix` only), `recGrill` (true when the request
needs fleshing out with the maintainer before it can be specified) and `event`, `recommended`.
