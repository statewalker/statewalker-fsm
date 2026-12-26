Read the variables `request`, `feedback` and `ticketList` with `read_data`, and the files `context.md` and `exploration.md` when they exist. `request` is the plan, spec or conversation to break up. `ticketList` (when set) is your previous breakdown and `feedback` what the user asked to change in it: start from it and apply the feedback.

Break the work into **tracer-bullet** tickets:
- Each slice cuts a narrow but complete path through every layer it needs (schema, API, UI, tests): vertical, never a horizontal slice of one layer.
- A completed slice is demoable or verifiable on its own.
- Each slice fits in a single fresh context window.
- Any prefactoring (from `## Prefactoring` in `exploration.md`) comes first: every other ticket waits for it.
- Use the project's glossary vocabulary (`## Glossary`) in titles and descriptions, and respect the ADRs (`## ADRs`).
- Avoid file paths and code snippets; only a prototype snippet that encodes a decision more precisely than prose (a state machine, a schema, a type shape) may be inlined, trimmed, noting it came from a prototype.

**A wide refactor** (one mechanical change, such as renaming a column or retyping a shared symbol, whose blast radius breaks call sites across the whole codebase) is the exception to vertical slicing: sequence it expand–contract. First an `expand` ticket adds the new form beside the old; then `migrate` batches sized by blast radius (per package, per directory), each blocked by the expand; then a `contract` ticket deletes the old form, blocked by every migrate batch. When even the batches cannot stay green alone, add an `integrate` ticket (integrate and verify on a shared integration branch) blocked by every batch.

Number the tickets from 1 in dependency order: every ticket's blockers have lower numbers. A ticket with no blockers can start immediately (`blockedBy: []`).

Return the variable `feature`: a bare kebab-case slug naming the feature (`order-export`).

Return the variable `tickets`: a JSON array, one object per ticket, in number order:

```
[{ "n": 1, "title": "<short descriptive name>", "kind": "<prefactor | slice | expand | migrate | contract | integrate>",
   "blockedBy": [<numbers of the tickets that must complete first>], "delivers": "<the end-to-end behaviour it makes work, from the user's view>",
   "criteria": ["<acceptance criterion>", "..."], "layers": ["<each layer a slice cuts through: schema, api, ui, tests, …>"],
   "verify": "<how it is demoed or verified on its own>" }]
```
