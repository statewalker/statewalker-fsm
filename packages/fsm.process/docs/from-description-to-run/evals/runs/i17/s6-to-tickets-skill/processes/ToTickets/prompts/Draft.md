Read the variables `request`, `feedback` and `ticketList` with `read_data`, and the files `context.md` and `exploration.md` (when it exists).

Break the work into **tracer-bullet** tickets:
- each slice cuts a narrow but complete path through every layer the change touches (schema, API, UI, tests): vertical, not a horizontal slice of one layer;
- a completed slice is demoable or verifiable on its own;
- each slice is sized to fit in a single fresh context window;
- any prefactoring (from `## Prefactoring` of `exploration.md`) comes first;
- titles and descriptions use the glossary's terms and respect the ADRs of `exploration.md`;
- avoid specific file paths and code snippets; only a snippet a prototype produced that encodes a decision more precisely than prose (a state machine, a schema, a type shape) goes in `snippet`, trimmed to the decision-rich part.

Give each ticket its blocking edges: the tickets that must complete before it can start (none: it can start immediately). Number the tickets from 1 in dependency order, blockers first, so every blocker has a smaller number.

**A wide refactor** (one mechanical change, a rename or a retype of a shared symbol, whose blast radius fans across the codebase so no vertical slice can land green) is not sliced: sequence it as expand–contract. First an `expand` ticket (the new form beside the old). Then `migrate` tickets moving the call sites in batches sized by blast radius (per package, per directory), each blocked by the expand. Last a `contract` ticket (delete the old form) blocked by every migrate ticket. When even the batches cannot stay green alone, add an `integrate` ticket (integrate and verify on a shared integration branch) blocked by every migrate ticket, and block the contract by it.

When `feedback` is given, the user saw `ticketList` and asked for that change: apply it, keep the rest.

Return the variable `tickets`: a JSON array, one object per ticket:

```
{"n": 1, "title": "<short descriptive name>", "slug": "<kebab-case>", "kind": "<prefactor | slice | expand | migrate | integrate | contract>", "layers": ["<schema | api | ui | tests | …: the layers it changes>"], "blockedBy": [<numbers of the tickets gating it>], "delivers": "<the end-to-end behaviour it makes work, from the user's view>", "criteria": ["<acceptance criterion>", "…"]}
```

(`"snippet": "<text>"` only for a prototype's snippet.) Return the variable `featureSlug`: the feature's name in kebab-case (`order-history`).
