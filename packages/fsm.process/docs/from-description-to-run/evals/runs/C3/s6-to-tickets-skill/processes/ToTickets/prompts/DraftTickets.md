Break the work in `work.md` into **tracer bullet** tickets. What is known of the code is in `codebase.md`, or in `explored` when the caller had already explored it.

When `feedback` is not empty, the user has seen the last breakdown (`tickets`) and asks for changes: revise that breakdown, change what the user asks, keep the rest, and renumber.

**Vertical slices**

- Each slice cuts a narrow but COMPLETE path through every layer (schema, API, UI, tests): vertical, not a horizontal slice of one layer.
- A completed slice is demoable or verifiable on its own.
- Each slice is sized to fit in a single fresh context window.
- Any prefactoring is done first: its tickets come before all others.

**Blocking edges.** Give each ticket the other tickets that must complete before it can start, and only those that genuinely gate it. A ticket with no blockers can start immediately.

**Wide refactors are the exception.** A wide refactor is one mechanical change (rename a column, retype a shared symbol) whose blast radius fans across the whole code base, so that no vertical slice can land green. Do not force it into a tracer bullet; sequence it as expand–contract:

1. `expand`: add the new form beside the old, so nothing breaks.
2. `migrate`: move the call sites over in batches sized by blast radius (per package, per directory), each batch its own ticket blocked by the expand; the build stays green from batch to batch because the old form still exists.
3. `contract`: delete the old form once no caller remains, blocked by every migrate ticket.

When even the batches cannot stay green alone, keep the sequence, let them share an integration branch (say so in each of these tickets), and add a final `integrate` ticket (integrate and verify) blocked by all of them; green is promised only there.

**Wording.** Titles and descriptions use the project's glossary and respect its ADRs. Describe behaviour from the user's perspective, not layer by layer. Avoid specific file paths and code snippets: they go stale fast. The one exception is a prototype's snippet that encodes a decision more precisely than prose can (state machine, reducer, schema, type shape): inline its decision-rich part in `delivers`, noting briefly that it came from a prototype.

Return the variable `tickets`, a list in dependency order (blockers first), each:

- `number`: 1, 2, 3… in list order
- `title`: a short descriptive name
- `kind`: `slice`, `prefactor`, `expand`, `migrate`, `contract` or `integrate`
- `refactor`: the wide refactor an expand, migrate, contract or integrate ticket belongs to; an empty string for the others
- `layers`: the layers it cuts through, tests included
- `blockedBy`: the numbers of the tickets that block it, all smaller than its own; an empty list when none
- `delivers`: the end-to-end behaviour this ticket makes work
- `check`: how the finished ticket is demonstrated or verified on its own
- `criteria`: its acceptance criteria, at least one

Return the variable `event`: `drafted`.
