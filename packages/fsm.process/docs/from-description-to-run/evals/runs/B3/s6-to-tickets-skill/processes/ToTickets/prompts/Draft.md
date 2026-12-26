Read the input variables with `read_data`, and `reference.md` and `codebase.md` when they are there. The work to break down is in `conversation` and `reference.md` (its comments count as much as its body).

When `feedback` is given, the user has seen `breakdown` and asked for those changes: apply them to `breakdown` and keep everything they do not touch.

Break the work into **tracer bullet** tickets:

- Each slice cuts a narrow but COMPLETE path through every layer the project has (schema, API, UI, tests): vertical, not a horizontal slice of one layer.
- A completed slice is demoable or verifiable on its own.
- Each slice is sized to fit in a single fresh context window.
- Any prefactoring is done first, in tickets of its own. Look for it: "Make the change easy, then make the easy change."

Give each ticket its blocking edges: only the tickets that must complete before it can start. A ticket with none can start immediately.

**A wide refactor is the exception.** It is one mechanical change (rename a column, retype a shared symbol) whose call sites are spread over the whole codebase, so that no vertical slice can land green. Sequence it as expand-contract:

1. `expand`: add the new form beside the old, so nothing breaks.
2. `migrate`: move the call sites over in batches sized by blast radius (per package, per directory), one ticket per batch, each blocked by the expand; CI stays green from batch to batch because the old form still exists.
3. `contract`: delete the old form once no caller remains, blocked by every migrate batch.
4. Only when the batches cannot stay green alone: keep the sequence, say in the tickets that they share an integration branch, and add a final `integrate` ticket (integrate and verify), blocked by every batch and by the contract. Green is promised only there.

Return `tickets`, a list in dependency order (blockers first). Each ticket has:

- `number`: 1, 2, 3… in that order.
- `title`: a short descriptive name, in the words of the project's glossary.
- `kind`: `prefactor`, `slice`, `expand`, `migrate`, `contract` or `integrate`.
- `refactor`: the name of the wide refactor, the same on each of its tickets; an empty string on every other ticket.
- `layers`: the layers the ticket touches (`["schema", "API", "tests"]`); a slice crosses at least two.
- `blockedBy`: the numbers of the tickets blocking it, all smaller than its own; `[]` when none.
- `delivers`: the end-to-end behaviour the ticket makes work, from the user's perspective, not a layer-by-layer implementation list.
- `criteria`: its acceptance criteria, one checkable sentence each, without a leading dash or box.

Respect the ADRs of the area. Write no file paths and no code snippets in the tickets: they go stale fast. One exception: when a prototype produced a snippet that encodes a decision more precisely than prose can (a state machine, a reducer, a schema, a type shape), put its decision-rich part in `delivers` and note briefly that it came from a prototype.

Return `feature`: a short name for the feature, two to four words, the same as before on a revision.

Return `event`: `drafted`.
