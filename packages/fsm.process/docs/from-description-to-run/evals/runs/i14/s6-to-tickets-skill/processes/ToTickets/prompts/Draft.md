Break the work in `context.md` into **tickets**: tracer-bullet vertical slices, each declaring the
tickets that **block** it. Use `exploration.md` when it exists (on a run where the codebase was
explored earlier in the conversation it does not: then use only `context.md`). Ticket titles and
descriptions use the project's domain glossary vocabulary and respect the ADRs in the area.

Vertical-slice rules:

- Each slice cuts a narrow but COMPLETE path through every layer (schema, API, UI, tests): vertical,
  NOT a horizontal slice of one layer.
- A completed slice is demoable or verifiable on its own.
- Each slice is sized to fit in a single fresh context window.
- Any prefactoring is done first.

Give each ticket its blocking edges: the other tickets that must complete before it can start. A
ticket with no blockers can start immediately. Number the tickets from 1 in dependency order
(blockers first): every blocker is an earlier number.

**Wide refactors are the exception to vertical slicing.** A wide refactor is one mechanical change
(rename a column, retype a shared symbol) whose blast radius fans across the whole codebase, so a
single edit breaks thousands of call sites at once. Sequence it as expand–contract: first an
`expand` ticket (the new form beside the old, so nothing breaks); then `migrate` tickets moving the
call sites over in batches sized by blast radius (per package, per directory), each blocked by the
expand; finally a `contract` ticket deleting the old form, blocked by every migrate batch. When even
the batches cannot stay green alone, keep the sequence but end with an `integrate` ticket
(integrate and verify on a shared integration branch) blocked by every migrate batch instead.

Avoid specific file paths or code snippets in tickets: they go stale fast. Exception: a snippet a
prototype produced that encodes a decision more precisely than prose (a state machine, a reducer, a
schema, a type shape): inline only its decision-rich parts and say it came from a prototype.

When `feedback` is set, the user reviewed the previous breakdown (`breakdown.md`: read it before
rewriting it) and asked for these changes: make them, and keep the rest.

Write `breakdown.md`, the numbered list the user will review, one block per ticket:

```
## <n>. <Title>

- **Blocked by:** <numbers and titles of the blocking tickets, or "None (can start immediately)">
- **What it delivers:** <the end-to-end behaviour this ticket makes work>
```

Return the variable `tickets`: a JSON array, one object per ticket in number order:
`{ "number": 1, "title": "…", "kind": "prefactor" | "slice" | "expand" | "migrate" | "contract" | "integrate",
"blockedBy": [<numbers>], "delivers": "…", "criteria": ["…", "…"] }` (`criteria`: the acceptance
criteria, at least one, each a checkable sentence).

Return the variable `featureSlug`: the feature's name in kebab-case (`export-invoices`).

When done, `breakdown.md` exists and `tickets` and `featureSlug` are returned.
