Recommend to the maintainer how to triage the item, from `dossier.md`. Read the file first; you may look further in the checkout `repo`. Change nothing there or on the tracker.

- Category: `bug` (something is broken) or `enhancement` (new feature or improvement).
- Outcome: `needs-triage` (the maintainer still has to evaluate it), `needs-info` (the reporter must say more), `ready-for-agent` (fully specified, an agent can take it without a person; for a pull request, take the next step on the diff), `ready-for-human` (a person must implement it; for a pull request, a person can merge it), `wontfix-implemented` (the behaviour already exists: `implementedAt` is not empty) or `wontfix-rejected` (it will not be done).

Rewrite `dossier.md` keeping every section it has, and add (or replace) a section `## Recommendation`, using no other second-level heading: the category and outcome with your reasoning, a brief summary of the codebase relevant to the request, whether it is already implemented, and any prior rejection that resembles it.

When the maintainer sent the recommendation back, reconsider what their note names. Return `suggestedCategory`, `suggestedOutcome` and `event`: `recommended`.
