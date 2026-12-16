Break the work in `context.md` (and the `request` variable) into **tracer bullet** tickets. Use the glossary vocabulary of `exploration.md` and respect its ADRs, when that file exists.

Vertical-slice rules:

- Each slice cuts a narrow but COMPLETE path through every layer (schema, API, UI, tests): vertical, NOT a horizontal slice of one layer.
- A completed slice is demoable or verifiable on its own.
- Each slice is sized to fit in a single fresh context window.
- Any prefactoring is done first.

Give each ticket its **blocking edges**: the other tickets that must complete before it can start. A ticket with no blockers can start immediately.

**Wide refactors are the exception to vertical slicing.** A wide refactor is one mechanical change (rename a column, retype a shared symbol) whose blast radius fans across the whole codebase, so no vertical slice can land green. Sequence it as expand–contract: first expand (add the new form beside the old so nothing breaks); then migrate the call sites in batches sized by blast radius (per package, per directory), each batch its own ticket blocked by the expand; finally contract (delete the old form) in a ticket blocked by every migrate batch. When even the batches can't stay green alone, keep the sequence but add a final integrate-and-verify ticket blocked by every migrate batch.

Avoid specific file paths or code snippets in titles and descriptions: they go stale fast. Exception: a snippet from a prototype that encodes a decision more precisely than prose (state machine, reducer, schema, type shape), trimmed to its decision-rich parts and noted as coming from a prototype.

If the previous visit ended with the user's feedback (the `feedback` variable and the reason above), revise the breakdown in `breakdown.md` as it asks; if it ended with a check's reason, fix what it names.

Number the tickets from 1 in dependency order, blockers first: every ticket's blockers have smaller numbers.

When done, these must exist:

- `breakdown.md` (read it first if it exists, then rewrite it): the proposed breakdown as a numbered list; for each ticket its **Title**, **Blocked by** (ticket numbers, or "None") and **What it delivers** (the end-to-end behaviour it makes work).
- Return the variable `tickets`: a JSON array, one object per ticket, `{ "n": 1, "title": "…", "slug": "kebab-case-title", "kind": "slice" | "prefactor" | "expand" | "migrate" | "contract" | "integrate", "blockedBy": [numbers], "delivers": "…", "criteria": ["acceptance criterion", …] }`.
- Return the variable `featureSlug`: a bare kebab-case slug naming the feature, such as `csv-export`.
