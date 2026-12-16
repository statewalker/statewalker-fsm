Read `context.md` and, when it exists, `exploration.md`. Break the work into **tracer-bullet tickets**:

- Each slice cuts a narrow but complete path through every layer (schema, API, UI, tests): vertical, not a horizontal slice of one layer.
- A completed slice is demoable or verifiable on its own.
- Each slice is sized to fit in a single fresh context window.
- Any prefactoring is done first (tickets of kind `prefactor`, numbered before every other ticket).
- Titles and descriptions use the glossary's vocabulary and respect the ADRs.
- Give each ticket its blocking edges: the tickets that must complete before it can start; one with no blockers can start immediately. Number the tickets from 1 in dependency order (blockers first): a ticket is blocked only by lower numbers.
- **Wide refactors** (one mechanical change, such as renaming a column, whose blast radius breaks thousands of call sites at once) are not vertical slices: sequence them as expand–contract. An `expand` ticket adds the new form beside the old; `migrate` tickets move the call sites over in batches sized by blast radius (per package, per directory), each blocked by the expand; a `contract` ticket deletes the old form, blocked by every migrate ticket. When even the batches cannot stay green alone, they share an integration branch and an `integrate` ticket (integrate and verify) is blocked by every migrate ticket.
- Avoid specific file paths or code snippets in the tickets: they go stale. Exception: a snippet from a prototype that encodes a decision more precisely than prose (a state machine, a schema, a type shape); keep only its decision-rich part and say it came from a prototype.

When `feedback` is not empty, the user sent the previous breakdown (`ticketList`) back: apply their feedback to it and keep the rest. When the previous visit ended with a reason starting with `Check:`, fix exactly what it names.

Return the variable `tickets`: a JSON list, one object per ticket:

```
{ "number": 1, "title": "short descriptive name", "kind": "slice" | "prefactor" | "expand" | "migrate" | "contract" | "integrate",
  "blockedBy": [ticket numbers], "delivers": "the end-to-end behaviour this ticket makes work, from the user's perspective",
  "criteria": ["acceptance criterion", "..."] }
```

Return the variable `featureSlug`: a short kebab-case name for the feature (`csv-export`).
