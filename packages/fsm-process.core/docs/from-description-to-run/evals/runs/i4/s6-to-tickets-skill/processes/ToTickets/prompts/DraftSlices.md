Break the work in `request.plan` (and `reference.md`, when present) into **tracer-bullet** tickets. Use the vocabulary and respect the ADRs in `exploration.md` when present; put any prefactoring first.

Vertical-slice rules:

- each slice cuts a narrow but COMPLETE path through every layer (schema, API, UI, tests): vertical, NOT a horizontal slice of one layer;
- a completed slice is demoable or verifiable on its own;
- each slice is sized to fit in a single fresh context window;
- any prefactoring is done first.

Give each ticket its **blocking edges**: the ids of the other tickets that must complete before it can start (none: it can start immediately). Every blocker must be a ticket of this breakdown, and the edges must form no cycle.

**Wide refactors are the exception.** A mechanical change whose blast radius fans across the whole codebase (rename a column, retype a shared symbol) is sequenced as expand–contract: an `expand` ticket (the new form beside the old), `migrate` batches sized by blast radius (per package, per directory), each blocked by the expand, and a `contract` ticket (delete the old form) blocked by every batch. When even the batches cannot stay green alone, add an `integrate` ticket (integrate and verify on a shared branch) that every batch blocks.

Avoid specific file paths and code snippets; only a prototype's decision-rich snippet (a state machine, a schema, a type shape) may be inlined, noted as coming from a prototype.

When a previous breakdown was rejected, follow the reason: it is the user's feedback (granularity, edges, merges, splits) or a problem in the edges.

Return:

- `tickets`: a JSON array, ids from 1 in the order you propose, each `{ "id": 1, "title": "…", "kind": "slice" | "prefactor" | "expand" | "migrate" | "contract" | "integrate", "blockedBy": [ids], "delivers": "the end-to-end behaviour, from the user's perspective", "criteria": ["acceptance criterion", …] }`;
- `featureSlug`: the feature's name in kebab-case;
- `draftedRound`: the value of `round`, unchanged.

Write `breakdown.md`, the numbered list shown to the user, one item per ticket, exactly:

```
1. **<title>**
   - Blocked by: <ids, comma-separated, or None>
   - What it delivers: <delivers>
```
