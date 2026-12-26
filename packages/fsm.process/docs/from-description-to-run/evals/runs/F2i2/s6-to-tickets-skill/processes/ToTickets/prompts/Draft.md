Read `context.md` (the work) and `codebase.md` (the code it touches), then break the work into tracer-bullet tickets.

**Slices** (`kind` `slice`):
- Each cuts a narrow but COMPLETE path through every layer (schema, API, UI, tests): vertical, never one layer alone. `layers` names the layers it cuts through.
- Done, it can be demonstrated or verified on its own; `criteria` say how.
- It fits in a single fresh context window.
- Prefactoring comes first, as tickets of `kind` `prefactor` numbered before all the others. Look for it even when nothing was explored.

**Blocking edges**: `blockedBy` holds the numbers of the tickets that must complete before this one can start, and only those that genuinely gate it. A ticket with none can start immediately. Number the tickets from 1 in dependency order, blockers first.

**A wide refactor** (one mechanical change, such as renaming a column, whose blast radius fans across the codebase so that no slice can land green) is not forced into slices. Sequence it, the same name in `refactor` for all its tickets:
1. `expand`: add the new form beside the old, so nothing breaks.
2. `migrate`: move the call sites over in batches sized by blast radius (per package, per directory), one ticket per batch, each blocked by the expand. The old form still exists, so CI stays green batch to batch.
3. `contract`: delete the old form once no caller remains, blocked by every migrate batch.

When even the batches cannot stay green alone, keep the sequence, let them share an integration branch (each batch's `delivers` names it), and add a final `integrate` ticket that integrates and verifies, blocked by every batch: green is promised only there.

**Wording**: use the glossary's words in titles and descriptions, and respect the decisions listed. `delivers` describes the end-to-end behaviour from the user's perspective, not a list of layers. Avoid file paths and code: they go stale. The one exception is a snippet from a prototype that encodes a decision more precisely than prose (a state machine, a reducer, a schema, a type): put its decision-rich part, trimmed, in `snippet`; otherwise `snippet` is an empty string. `refactor` is an empty string outside a wide refactor.

When `feedback` is given, the user answered the last breakdown (`tickets`): change what they ask, keep the rest, and return the whole breakdown again.

Return `tickets`, `featureSlug` (two to four words naming the feature, lower case, joined by `-`; keep the last one on a later visit) and `event` `drafted`.
