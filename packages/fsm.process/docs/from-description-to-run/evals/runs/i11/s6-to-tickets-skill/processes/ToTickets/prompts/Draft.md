Break the work in `context.md` into **tracer-bullet tickets**, using `exploration.md`: ticket titles and descriptions use the project's glossary vocabulary and respect the ADRs listed there.

Rules for the slices:

- Each slice cuts a narrow but COMPLETE path through every layer (schema, API, UI, tests): vertical, NOT a horizontal slice of one layer.
- A completed slice is demoable or verifiable on its own: give it acceptance criteria that show it.
- Each slice is sized to fit in a single fresh context window.
- Prefactoring (from `## Prefactoring`) comes first, as `prefactor` tickets, before every other ticket.
- Give each ticket its blocking edges: the tickets that must complete before it can start. A ticket with no blockers has an empty list.
- **Wide refactors** (one mechanical change whose blast radius fans across the codebase, such as renaming a column) are not vertical slices: sequence them expand–contract. An `expand` ticket adds the new form beside the old. Then `migrate` tickets move the call sites over in batches sized by blast radius (per package, per directory), each blocked by the expand. Finally a `contract` ticket deletes the old form, blocked by every migrate batch. When even the batches cannot stay green alone, keep the sequence and add a final `integrate` ticket (integrate-and-verify on a shared integration branch) blocked by every migrate batch.
- Avoid specific file paths and code snippets; only inline a snippet a prototype produced when it encodes a decision (a state machine, a schema, a type shape) more precisely than prose, trimmed to the decision, and say it came from a prototype.

Number the tickets from 1 in dependency order: every blocker has a lower number than the ticket it blocks.

Return the variable `tickets`: a JSON array, one object per ticket:

```
{ "n": 1, "slug": "kebab-case-name", "title": "Short descriptive name", "kind": "prefactor" | "slice" | "expand" | "migrate" | "contract" | "integrate",
  "delivers": "the end-to-end behaviour this ticket makes work, from the user's perspective",
  "criteria": ["acceptance criterion", "..."], "blockedBy": [numbers of the tickets that gate it] }
```

Return the variable `featureSlug`: a short kebab-case name of the feature (for example `csv-export`).

When `feedback` is given, the user saw the previous breakdown (`breakdown.md`) and asked for these changes: apply them. When the previous visit ended with a list of broken rules, fix every one of them.
