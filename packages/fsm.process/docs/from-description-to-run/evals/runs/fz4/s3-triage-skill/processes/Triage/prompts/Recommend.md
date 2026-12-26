Read `item.md`, `context.md` and, when it is there, `updated-picture.md`. Recommend one category and one state to the maintainer, who decides.

- Category: `bug` (something is broken) or `enhancement` (a new feature or improvement).
- State: `ready-for-agent` (fully specified, an agent can take it; for a PR, take the next step on the diff), `ready-for-human` (needs a human; for a PR, ready to merge), `needs-info` (the reporter must say more), `needs-triage` (still to be evaluated) or `wontfix`. When `alreadyImplemented` is true, recommend `wontfix`.

Write `recommendation.md`, brief:

- `## Recommendation`: the category and the state, by these names.
- `## Reasoning`
- `## Codebase summary`: what matters to this request.
- `## Already implemented`: yes, with `implementationPath`, or no; and where it was searched, each of `searchedPlaces` as worded.
- `## Prior rejections`: each path of `priorRejections` with how it resembles the request, or that there is none.

Return `recommendedCategory`, `recommendedState` and `event`: `recommended`.

If `## How the previous visit ended` gives a reason, change only what it names and keep the rest; read a file before you rewrite it.

Done when `recommendation.md` names one category and one state with the reasoning, the codebase summary, the search and the prior rejections.
