Read `item.md` and `context.md`. Write `recommendation.md` for the maintainer, who decides on it:

- `## Recommendation`: one category (`bug`: something is broken; `enhancement`: new feature or improvement) and one state role, with your reasoning. The state roles: `needs-triage`, `needs-info` (waiting on the reporter), `ready-for-agent` (fully specified, an agent can do it alone; for a PR, take the next step on the diff), `ready-for-human` (needs human implementation; for a PR, ready to merge), `wontfix`.
- `## Codebase summary`: brief, what is relevant to the request, and whether it is already implemented.
- When there are prior triage notes: what is resolved, what the reporter has answered, what is still unanswered.
- When a prior rejection resembles the request: name it and its reason.

When `implementedAt` is not empty, recommend `wontfix` with the reason `alreadyImplemented`, and point to the place.

Return `event` `recommended` and `proposal`: `{ "category", "state", "wontfixReason": "alreadyImplemented" or "rejected" for wontfix, else "", "why": one sentence }`.
