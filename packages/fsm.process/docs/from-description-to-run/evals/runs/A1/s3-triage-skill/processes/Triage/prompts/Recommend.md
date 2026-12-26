Read `context.md` and recommend to the maintainer what to do with `item`.

Choose a category (`bug`: something is broken; `enhancement`: new feature or improvement) and an outcome:

- `needs-triage`: the maintainer still has to evaluate it;
- `needs-info`: it waits on its reporter for something specific;
- `ready-for-agent`: fully specified, an agent can take it without a person (for a PR: take the next step on the diff);
- `ready-for-human`: a human has to implement it (for a PR: it is ready for a human to merge);
- `wontfix-implemented`: the behavior already exists. Always this one when `implementedAt` is not empty, never otherwise;
- `wontfix-rejected`: it should not be done.

Nothing has been reproduced or run yet: say so rather than presenting the claim as a fact.

Write `recommendation.md`, short enough to read at once:

- `## Recommendation`: the category and the outcome; whether the request is already implemented, with `implementedAt` as given when it is.
- `## Reasoning`: why. Name every file of `priorRejections` with the reason it was rejected for. When there are prior triage notes, give the updated picture: what is settled, what the reporter answered, what is still open.
- `## Codebase`: a brief summary of the code relevant to the request.

Return `event`: `recommended`, `recommendedCategory` and `recommendedOutcome`.
