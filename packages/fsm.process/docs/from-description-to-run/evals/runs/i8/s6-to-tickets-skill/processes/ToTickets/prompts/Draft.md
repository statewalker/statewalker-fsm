Break the work in `context.md` into tracer-bullet tickets, using `exploration.md`.

Rules for each ticket:

- A vertical slice: a narrow but complete path through every layer (schema, API, UI, tests), never a
  horizontal slice of one layer. A completed slice is demoable or verifiable on its own.
- Sized to fit in a single fresh context window.
- Prefactoring (from `exploration.md`) comes first.
- Titles and descriptions use the glossary's vocabulary and respect the ADRs.
- Avoid specific file paths and code snippets; only a snippet from a prototype that encodes a decision
  more precisely than prose (a state machine, a schema, a type shape) may be inlined, trimmed, saying it
  came from a prototype.
- Its blocking edges: the tickets that must complete before it can start; none when it can start at once.

A wide refactor (one mechanical change whose blast radius fans across the codebase, such as renaming a
column) is the exception: sequence it as expand–contract. An `expand` ticket adds the new form beside the
old; `migrate` tickets move the call sites in batches sized by blast radius (per package, per directory),
each blocked by the expand; a `contract` ticket deletes the old form, blocked by every migrate batch. When
even the batches cannot stay green alone, they share an integration branch and an `integrate` ticket
(integrate and verify), blocked by every migrate batch, is the only one promised green.

Set `tickets` to a JSON list, numbered 1, 2, 3… in dependency order (blockers first: a ticket is blocked
only by lower numbers), each:

```
{ "number": 1, "title": "…", "kind": "prefactor | slice | expand | migrate | contract | integrate",
  "blockedBy": [<numbers>], "delivers": "the end-to-end behaviour this ticket makes work, from the user's perspective",
  "criteria": ["acceptance criterion", "…"] }
```

Set `featureSlug` to a short kebab-case name of the feature.

Write `breakdown.md`: the proposed breakdown as a numbered list, for each ticket its **Title**, **Blocked
by** (numbers and titles, or "None (can start immediately)") and **What it delivers**.

When the previous breakdown was sent back, the reason says what the user (or a check) asked to change:
change that, and keep the rest.
