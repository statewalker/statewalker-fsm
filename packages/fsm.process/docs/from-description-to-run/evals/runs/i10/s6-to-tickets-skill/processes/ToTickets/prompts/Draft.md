Break the work in `context.md` into **tickets**: tracer-bullet vertical slices, each declaring the tickets that block it.

1. Explore the codebase at the path in the `repo` variable (Read, Bash: `ls`, `git log`, `grep`) to understand the current state of the code. Ticket titles and descriptions use the project's domain glossary vocabulary (`CONTEXT.md`) and respect the ADRs in the area you are touching (`docs/adr/`).
2. Look for opportunities to prefactor the code to make the implementation easier ("make the change easy, then make the easy change"). Any prefactoring is done first.
3. Vertical slices: each ticket cuts a narrow but COMPLETE path through every layer (schema, API, UI, tests), not a horizontal slice of one layer; a completed ticket is demoable or verifiable on its own; each is sized to fit in a single fresh context window.
4. Wide refactors are the exception: one mechanical change (rename a column, retype a shared symbol) whose blast radius fans across the whole codebase. Sequence it as expand–contract: an `expand` ticket adds the new form beside the old; `migrate` tickets move the call sites in batches sized by blast radius (per package, per directory), each blocked by the expand; a `contract` ticket deletes the old form, blocked by every migrate batch. When even the batches cannot stay green alone, add an `integrate` ticket (integrate-and-verify) blocked by every migrate batch.
5. Give each ticket its blocking edges: the earlier tickets that must complete before it can start. Number the tickets from 1 in dependency order: blockers first, so every blocker has a lower number. A ticket with no blockers can start immediately.
6. Avoid specific file paths and code snippets: they go stale. Exception: a snippet from a prototype that encodes a decision more precisely than prose (a state machine, a schema, a type shape), trimmed to the decision-rich part and noted as coming from a prototype.
7. When `feedback` is set, it is the user's feedback on the previous draft (`breakdown.md`): revise that draft to follow it.

Return the variable `tickets`: a JSON array, one object per ticket, in order:

```
[{ "number": 1, "title": "Short descriptive name", "slug": "kebab-case-name", "kind": "slice",
   "blockedBy": [], "delivers": "The end-to-end behaviour this ticket makes work, from the user's perspective",
   "criteria": ["Acceptance criterion 1", "Acceptance criterion 2"] }]
```

`kind` is one of `prefactor`, `slice`, `expand`, `migrate`, `contract`, `integrate`; `blockedBy` lists ticket numbers.

Return the variable `featureSlug`: a short kebab-case name for the feature (`csv-export`).

Write `breakdown.md`: the proposed breakdown as a numbered list the user reads, one item per ticket:

```
1. **<Title>**
   - Blocked by: <numbers and titles, or "None (can start immediately)">
   - What it delivers: <the end-to-end behaviour>
```

When done, `tickets`, `featureSlug` and `breakdown.md` exist.
