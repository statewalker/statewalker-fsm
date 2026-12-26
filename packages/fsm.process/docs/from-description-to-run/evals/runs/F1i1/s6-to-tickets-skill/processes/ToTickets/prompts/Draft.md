Break the work in `source-context.md` into tracer-bullet tickets, using what `exploration.md` found.
Use the project's glossary vocabulary and respect its ADRs.

Vertical slices:

- Each slice cuts a narrow but complete path through every layer (schema, API, UI, tests), never a
  horizontal slice of one layer.
- A completed slice is demoable or verifiable on its own.
- Each slice fits in a single fresh context window.
- Any prefactoring comes first.

Give each ticket its blocking edges: only the tickets that must complete before it can start.

A wide refactor (one mechanical change whose blast radius fans across the codebase, so that no
vertical slice can land green) is the exception: sequence it as expand-contract. First a ticket that
adds the new form beside the old; then migration batches sized by blast radius (per package, per
directory), each its own ticket blocked by the expand, CI staying green; finally a contract ticket
that deletes the old form, blocked by every batch. When even the batches cannot stay green alone,
they share an integration branch and all block a final integrate-and-verify ticket, where alone
green is promised.

In the text of a ticket avoid specific file paths and code snippets. The exception: a snippet from a
prototype that states a decision more precisely than prose (state machine, reducer, schema, type
shape), trimmed to the decision-rich part and marked as coming from a prototype.

When `feedback` is not empty, the user saw your previous breakdown (`breakdown.md`, `tickets`):
change it as they ask. A full rejection calls for a different breakdown.

Write `breakdown.md` as a numbered list, each ticket with **Title**, **Blocked by** (or "None") and
**What it delivers** (the end-to-end behaviour it makes work). Return:

- `tickets`: the same list as `{ n, title, slug, blockedBy, build, criteria }`, numbered from 1 in
  dependency order so that every blocker has a smaller number than the ticket it blocks; `build` is
  the end-to-end behaviour from the user's perspective, `criteria` the acceptance criteria;
- `featureSlug`: a short slug for the feature;
- `event`: `drafted`.

Publish nothing.
