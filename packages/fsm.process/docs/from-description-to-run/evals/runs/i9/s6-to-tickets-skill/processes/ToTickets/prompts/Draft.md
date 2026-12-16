Break the work in `context.md` into **tracer-bullet tickets**. Use the project's domain glossary
vocabulary and respect its ADRs: they are in `exploration.md`, or in the `codebaseNotes` variable when
the codebase was explored before this run.

Vertical-slice rules:

- Each slice cuts a narrow but COMPLETE path through every layer (schema, API, UI, tests): vertical,
  NOT a horizontal slice of one layer.
- A completed slice is demoable or verifiable on its own.
- Each slice is sized to fit in a single fresh context window.
- Any prefactoring is done first.

Give each ticket its **blocking edges**: the other tickets that must complete before it can start. A
ticket with no blockers can start immediately. Number the tickets from 1 in dependency order:
blockers first, so every ticket's blockers have lower numbers.

**Wide refactors are the exception to vertical slicing.** A wide refactor is one mechanical change
(rename a column, retype a shared symbol) whose blast radius fans across the whole codebase, so no
vertical slice can land green. Sequence it as expand–contract: first an **expand** ticket (add the new
form beside the old); then **migrate** the call sites in batches sized by blast radius (per package,
per directory), each batch its own ticket blocked by the expand; finally a **contract** ticket (delete
the old form) blocked by every migrate batch. When even the batches cannot stay green alone, add a
final **integrate**-and-verify ticket blocked by every batch.

Avoid specific file paths and code snippets in the tickets: they go stale fast. Exception: a snippet
a prototype produced that encodes a decision more precisely than prose (a state machine, a schema, a
type shape), trimmed to the decision-rich part and noted as coming from a prototype.

When the previous breakdown was sent back, follow the reason: the user's feedback on granularity,
edges, merges and splits, or the rule the breakdown broke.

Write `breakdown.md`: a numbered list, one item per ticket, each showing
**Title**, **Blocked by** (the ticket numbers, or "None") and **What it delivers** (the end-to-end
behaviour it makes work).

Return the variable `tickets`: a JSON array, one object per ticket in number order:

```
{ "n": 1, "title": "…", "kind": "prefactor" | "slice" | "expand" | "migrate" | "contract" | "integrate",
  "blockedBy": [<numbers>], "delivers": "…", "criteria": ["acceptance criterion", "…"] }
```

Return the variable `slug`: the feature's slug, kebab-case (`statement-csv-export`).
