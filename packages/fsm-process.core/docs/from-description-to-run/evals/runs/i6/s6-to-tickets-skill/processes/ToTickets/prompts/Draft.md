Break the plan in `context.md` into tracer-bullet tickets. Use `exploration.md` when it exists: its glossary words in every title and description, its ADRs respected, its prefactoring as the first tickets.

Rules for each ticket:

- A vertical slice: a narrow but complete path through every layer (schema, API, UI, tests), never one layer alone.
- Demoable or verifiable on its own once done.
- Small enough for a single fresh context window.
- Prefactoring tickets come first.
- A wide refactor (one mechanical change whose blast radius breaks thousands of call sites at once) is not sliced vertically: sequence it expand–contract. `expand` adds the new form beside the old; one `migrate` ticket per batch of call sites (per package or directory), each blocked by the expand; `contract` deletes the old form, blocked by every migrate batch. When even the batches cannot stay green alone, add a final `integrate` ticket (integrate and verify on a shared branch) blocked by every batch.
- No specific file paths or code snippets, unless a prototype produced a snippet that encodes a decision more precisely than prose (then trim it to the decision and say it came from a prototype).

Give each ticket its blocking edges: the tickets that must be complete before it can start (none: it can start immediately). Number the tickets from 1 in dependency order: every blocker has a lower number than the ticket it blocks.

Return:

- `tickets`: a JSON array, one object per ticket, in order: `{ "n": 1, "title": "short descriptive name", "kind": "prefactor" | "slice" | "expand" | "migrate" | "contract" | "integrate", "blockedBy": [numbers], "delivers": "the end-to-end behaviour it makes work, from the user's perspective", "criteria": ["acceptance criterion", ...] }`. Do not use the character sequence " — " inside the values.
- `draftedRound`: the value of the `round` variable, unchanged.

Write `breakdown.md`: a heading `# Proposed breakdown`, then a numbered list, one item per ticket: `N. **Title**`, then the sub-items `- Blocked by: <numbers, or None>` and `- What it delivers: <behaviour>`.

When `tickets` already holds a previous breakdown and it was sent back, start from it and change exactly what the reason asks (merge, split, re-wire edges); keep the rest.
