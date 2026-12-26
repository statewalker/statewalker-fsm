Break the work into tickets. The work is what `request` asks; read `source.md` (the reference it names, with its comments) and `codebase.md` (what the exploration of the code found) when they are there. Without `codebase.md`, what is known of the code is in the request.

**Tracer bullets.** Each ticket of kind `slice` is a vertical slice:

- it cuts a narrow but complete path through every layer the work touches (schema, API, UI, tests), never a horizontal slice of one layer; name those layers in `layers`;
- once done, it can be demonstrated or verified on its own;
- it fits in a single fresh context window.

Prefactoring that makes the work easy (kind `prefactor`) comes first, before every slice.

**Wide refactors are the exception.** One mechanical change (a renamed column, a retyped shared symbol) that breaks call sites across the whole codebase at once is no slice. Sequence it, giving all its tickets the same name in `refactor`:

- `expand`: add the new form beside the old, so nothing breaks;
- `migrate`: move the call sites over in batches sized by how far the change reaches (per package, per directory), each batch its own ticket blocked by the expand, CI staying green;
- `contract`: delete the old form, blocked by every migrate ticket;
- when even the batches cannot stay green alone, keep the sequence, say in the migrate tickets that they share an integration branch, and add a last ticket of kind `integrate`, blocked by all of them, that integrates and verifies: green is promised only there.

**Blocking edges.** `blockedBy` holds the numbers of the tickets that must be complete before this one can start: only those that genuinely gate it. A ticket with none can start immediately.

**Each ticket's text.** Use the vocabulary and respect the decisions in `codebase.md`. `delivers` is the end-to-end behaviour the ticket makes work, from the user's perspective, not a list of layers to implement. `criteria` are its acceptance criteria. Avoid specific file paths and code snippets: they go stale. One exception: when a prototype produced a snippet that states a decision more precisely than prose can (a state machine, a reducer, a schema, a type), put its decision-rich part in `snippet` and note there that it came from a prototype; otherwise `snippet` is an empty string.

**When the user sent the breakdown back**, `tickets` holds it and `feedback` every change asked for so far. Change what they ask, renumber, and leave the rest as it was.

Return the variables:

- `tickets`: the list, numbered 1, 2, 3… without gaps in dependency order (every blocker has a smaller number) and listed in that order, each an object with `number`, `title`, `kind`, `refactor` (an empty string unless it belongs to a wide refactor), `layers`, `delivers`, `snippet`, `blockedBy`, `criteria`;
- `feature`: a slug for the whole, lower case with hyphens, such as `export-reports`;
- `event`: `drafted`.
