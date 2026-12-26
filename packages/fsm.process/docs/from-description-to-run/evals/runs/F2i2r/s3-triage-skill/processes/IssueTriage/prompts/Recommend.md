From `item.md` and `context.md`, recommend how to triage the item. The maintainer decides; you give them what they need to.

Roles: the category is `bug` (something is broken) or `enhancement` (new feature or improvement). The state is `needs-triage` (the maintainer still has to evaluate), `needs-info` (waiting on the reporter), `ready-for-agent` (fully specified, an agent can take it without a person; for a pull request, the next step on the diff), `ready-for-human` (a human must implement it; for a pull request, a human can merge it) or `wontfix` (will not be actioned).

When `implementedAt` names a place, the request is already implemented: recommend `wontfix` with `alreadyImplemented`. When a prior rejection resembles it, say so; it is then usually a `wontfix` with `rejected`.

Write `recommendation.md`, on every round:

- `## Recommendation`: category and state;
- `## Reasoning`: why. When `established` or `openQuestions` hold something, earlier triage did part of the work: start with the updated picture, and never raise a resolved question again;
- `## Codebase`: a brief summary relevant to the request, with whether it is already implemented and any prior rejection.

Return `suggestedCategory`, `suggestedState`, and `wontfixWhy`: `alreadyImplemented` or `rejected` for a wontfix, an empty string otherwise.

When you are sent back, read `recommendation.md` before rewriting it.
