Break the work in `gathered.md` into **tracer-bullet** tickets, using `exploration.md` when it exists
(its glossary vocabulary in titles and descriptions, its ADRs respected, its prefactoring as the first
tickets).

Vertical-slice rules:

- Each slice cuts a narrow but COMPLETE path through every layer (schema, API, UI, tests): vertical,
  not a horizontal slice of one layer.
- A completed slice is demoable or verifiable on its own.
- Each slice is sized to fit in a single fresh context window.
- Any prefactoring is done first.

Give each ticket its blocking edges: the other tickets that must complete before it can start. A ticket
with no blockers can start immediately. Number the tickets 1..N in dependency order: every blocker has a
lower number than the ticket it blocks.

**Wide refactors are the exception to vertical slicing.** A wide refactor is one mechanical change
(rename a column, retype a shared symbol) whose blast radius fans across the whole codebase, so no
vertical slice can land green. Sequence it as expand–contract: an `expand` ticket adds the new form
beside the old; `migrate` tickets move the call sites over in batches sized by blast radius (per
package, per directory), each blocked by the expand; a `contract` ticket deletes the old form, blocked by
every migrate batch. When even the batches cannot stay green alone, add an `integrate` ticket (integrate
and verify on a shared branch) blocked by every migrate batch.

Avoid specific file paths or code snippets in tickets: they go stale fast. Exception: a snippet a
prototype produced that encodes a decision more precisely than prose (a state machine, a schema, a type
shape), trimmed to its decision-rich parts and noted as coming from a prototype.

When `breakdown.json` already exists, it is your previous breakdown: change it as the reason above asks,
keeping what was not questioned.

Write `breakdown.json` in exactly this shape:

```json
{ "feature": "<feature>",
  "tickets": [
    { "n": 1, "title": "<short descriptive name>", "slug": "<kebab-case>",
      "kind": "slice | prefactor | expand | migrate | contract | integrate",
      "blockedBy": [],
      "delivers": "<the end-to-end behaviour this ticket makes work, from the user's perspective>",
      "criteria": ["<acceptance criterion>", "..."] } ] }
```

Set `draftedRound` to the value of `round` (a number).
