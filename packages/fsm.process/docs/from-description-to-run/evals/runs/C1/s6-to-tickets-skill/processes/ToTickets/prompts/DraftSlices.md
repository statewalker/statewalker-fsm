Break the work in `context.md` into **tracer bullet** tickets. What is known of the codebase is in `codebase.md`, or in the variable `codebaseNotes` when it was explored earlier; look into the folder `repository` when a detail is missing (read only).

On a redraft, `tickets` holds the previous breakdown and `feedback` what the user asked to change: change that, and keep the rest.

**Vertical slices** (kind `slice`):
- Each cuts a narrow but COMPLETE path through every layer the project has (schema, API, UI, tests): vertical, NOT a horizontal slice of one layer.
- A completed slice is demoable or verifiable on its own.
- Each is sized to fit in a single fresh context window.

**Prefactoring** (kind `prefactor`) is done first: these tickets come before all others.

**Blocking edges**: `blockedBy` lists the tickets that must complete before this one can start, and only those that genuinely gate it. A ticket with no blockers can start immediately.

**Wide refactors are the exception to vertical slicing.** A wide refactor is one mechanical change (rename a column, retype a shared symbol) whose blast radius fans across the whole codebase, so no vertical slice can land green. Sequence it as expand–contract:
- kind `expand`: add the new form beside the old, so nothing breaks;
- kind `migrate`: move the call sites over in batches sized by blast radius (per package, per directory), each batch its own ticket blocked by the expand, CI staying green batch to batch because the old form still exists;
- kind `contract`: delete the old form once no caller remains, blocked by every migrate batch.

Only when even the batches cannot stay green alone, keep that sequence but let the batches share an integration branch, and add a final ticket of kind `integrate` (integrate and verify), the last of its refactor and blocked by every migrate batch. Say in those tickets that they share the branch and that green is promised only at the final one.

**Wording**: titles and descriptions use the project's domain glossary vocabulary and respect its ADRs. Avoid specific file paths and code snippets: they go stale fast. Exception: when a prototype produced a snippet that encodes a decision more precisely than prose can (state machine, reducer, schema, type shape), put it inline in `delivers`, trimmed to the decision-rich parts, and note briefly that it came from a prototype.

Return:
- the variable `featureSlug`: a short name of the feature, lower-case words joined by hyphens;
- the variable `tickets`: a list in dependency order (blockers first), each
  `{ "number", "title", "kind", "blockedBy", "delivers", "acceptance", "layers", "refactor" }`:
  - `number`: 1, 2, 3… in list order; `blockedBy`: a list of lower numbers, `[]` for none;
  - `title`: a short descriptive name;
  - `delivers`: the end-to-end behaviour this ticket makes work, from the user's perspective, not a layer-by-layer implementation list;
  - `acceptance`: the acceptance criteria, one sentence each, at least one;
  - `layers`: the names of the layers the ticket cuts through (tests count as a layer; a slice has at least two);
  - `refactor`: for `expand`, `migrate`, `contract` and `integrate`, the same short name on every ticket of one wide refactor; else an empty string;
- the event `drafted`.
