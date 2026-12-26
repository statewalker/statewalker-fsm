Read the `sourceText` variable and, when given, `codebaseNotes`. Break the work into **tracer bullet** tickets.

When `quizComments` is given, the user sent back the breakdown in `tickets`: redraft it to follow the comments and keep the rest.

Rules for a slice:
- It cuts a narrow but COMPLETE path through every layer (schema, API, UI, tests): vertical, NOT a horizontal slice of one layer.
- Completed, it is demoable or verifiable on its own.
- It fits in a single fresh context window.
- Any prefactoring is done first: its own tickets, before the slices, blocking those they ease.

Blocking edges: a ticket is blocked by the other tickets that must complete before it can start, and only by those. A ticket with no blockers can start immediately.

A **wide refactor** is the exception: one mechanical change (rename a column, retype a shared symbol) whose blast radius fans across the whole codebase, so no vertical slice can land green. Sequence it as **expand–contract**:
- `expand`: add the new form beside the old so nothing breaks.
- `migrate`: move the call sites over in batches sized by blast radius (per package, per directory), each batch its own ticket blocked by the expand; CI stays green batch to batch because the old form still exists.
- `contract`: delete the old form once no caller remains, blocked by every migrate batch.
- Only when even the batches cannot stay green alone: keep the sequence, let the batches share an integration branch (each says so in `delivers`), and add a final `integrate` ticket, integrate and verify, blocked by every batch; green is promised only there.

Wording: titles and descriptions use the project's glossary vocabulary and respect its ADRs. Avoid specific file paths and code snippets: they go stale fast. Exception: a prototype's snippet in `sourceText` that encodes a decision more precisely than prose can; inline only its decision-rich parts and note briefly that it came from a prototype.

Return:
- `featureSlug`: a short name for the feature, lower case with hyphens.
- `tickets`: the list in dependency order, blockers first. Each has
  - `number`: its place in the list, from 1;
  - `title`: short and descriptive;
  - `kind`: `slice`, `prefactor`, `expand`, `migrate`, `contract` or `integrate`;
  - `wideRefactor`: the name of the wide refactor it belongs to, the same on all its tickets; an empty string otherwise;
  - `delivers`: the end-to-end behaviour this ticket makes work, from the user's perspective, not a layer-by-layer list;
  - `layers`: the layers it cuts through;
  - `demo`: how its completion is shown or verified on its own;
  - `acceptanceCriteria`: at least one, each a plain sentence without a checkbox;
  - `blockedBy`: the numbers of the tickets blocking it, all earlier in the list; an empty list when none.
- `event`: `drafted`.
