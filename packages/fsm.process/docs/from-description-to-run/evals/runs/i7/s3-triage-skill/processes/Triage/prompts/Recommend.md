Tell the maintainer your category and state recommendation for the item, with reasoning, plus a brief codebase summary relevant to the request, including whether it is already implemented (`implementedAt`) or resembles a prior rejection (`priorRejection`). Read `context.md`.

- category: `bug` (something is broken) or `enhancement` (new feature or improvement).
- state: `needs-triage` (needs more evaluation), `needs-info` (waiting on the reporter), `ready-for-agent` (fully specified, an AFK agent can do it; for a PR: an agent should take the next step on the diff), `ready-for-human` (needs human implementation: judgment calls, external access, design decisions, manual testing; for a PR: ready for a human to merge), `wontfix` (will not be actioned).
- for `wontfix`, why: `implemented` (the change already exists), `rejectedBug` (not a bug), `rejectedEnhancement` (we will not build it).
- grill: `true` when the request needs fleshing out before it can be handed on.

Write `recommendation.md` with `## Recommendation`, `## Reasoning` and `## Codebase`. Return `recommended` as `{ "category": ..., "state": ..., "grill": true|false, "wontfixReason": ... }` (`wontfixReason` only for wontfix).
