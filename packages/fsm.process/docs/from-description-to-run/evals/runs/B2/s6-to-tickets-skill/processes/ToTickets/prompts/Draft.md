Break the work into tickets. The work is what `conversation` describes and, when it is there, `source.md` in full. `codebase.md`, when it is there, holds what the exploration found: word titles and descriptions in its glossary's terms, respect its ADRs, and turn the prefactoring worth doing into tickets of their own.

**Slices.** By default each ticket is a tracer bullet, kind `slice`:

- it cuts a narrow but complete path through every layer it needs (schema, API, UI, tests), never a horizontal slice of one layer;
- once completed it can be demoed or verified on its own;
- it fits in a single fresh context window;
- prefactoring is done first, in tickets of kind `prefactor` ahead of all the others.

**Blocking edges.** A ticket is blocked by the tickets that must be complete before it can start, and by no others. One with no blockers can start immediately.

**Wide refactors are the exception.** A wide refactor is one mechanical change (rename a column, retype a shared symbol) that breaks call sites all over the codebase at once, so no slice of it can land green. Do not force it into a slice. Sequence it:

1. `expand`: add the new form beside the old, so nothing breaks;
2. `migrate`: move the call sites over in batches sized by how far the change reaches (per package, per directory), one ticket per batch, each blocked by the expand; the old form still exists, so CI stays green from batch to batch;
3. `contract`: delete the old form once no caller is left, blocked by every migrate batch.

When even the batches cannot stay green alone, keep this sequence on one shared integration branch, say so in each batch's `whatToBuild`, and add a final `integrate` ticket (integrate and verify) blocked by every migrate batch and by the contract; green is promised only there.

**Wording.** Name no file paths and paste no code: they go stale fast. One exception: when a prototype produced a snippet that states a decision more precisely than prose can (a state machine, reducer, schema or type shape), put its decision-rich parts in `whatToBuild` and note briefly that it came from a prototype.

**On a later visit**, `feedback` holds what the user asked to change and `tickets` the breakdown as it stands. Change what they asked, keep the rest, and renumber.

Return the variables:

- `event`: `drafted`; or `noSource` when the material describes no work that could be broken down.
- `tickets`: the list, blockers first. Each ticket is an object with every one of these fields:
  - `number`: 1, 2, 3… in list order;
  - `title`: a short descriptive name;
  - `kind`: `prefactor`, `slice`, `expand`, `migrate`, `contract` or `integrate`;
  - `whatToBuild`: the end-to-end behaviour this ticket makes work, from the user's perspective, not a list of work per layer;
  - `criteria`: its acceptance criteria, each one checkable sentence without a checkbox;
  - `blockedBy`: the numbers of the tickets blocking it, all smaller than its own; `[]` for none;
  - `layers`: the layers it touches, `["schema", "api", "ui", "tests"]`; a slice names at least two;
  - `demo`: how the finished ticket is demoed or verified on its own;
  - `refactor`: the wide refactor's name, the same on all its tickets; `""` for a `prefactor` or a `slice`.
- `featureSlug`: a short name for the feature in lower case with hyphens (`order-returns`).
- `draftProblem`: with `noSource` only, one sentence saying what is missing.
