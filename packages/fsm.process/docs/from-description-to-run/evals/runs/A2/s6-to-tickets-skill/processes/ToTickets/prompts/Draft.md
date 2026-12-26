Break the work into tickets. The work is what `request` holds and, when it is there, `source.md` (the reference in full; a later comment overrides the body). When `codebase.md` is there, use its glossary's terms in titles and descriptions, respect its ADRs and take up its prefactoring where it makes the work easier; without it, go by what `request` says of the code.

Draft **tracer bullets** (`kind`: `slice`):

- each cuts a narrow but complete path through every layer the project has (schema, API, UI, tests), never one layer alone; name them in `layers`;
- each finished ticket can be demonstrated or verified on its own; say how in `demo`;
- each fits in a single fresh context window;
- prefactoring (`kind`: `prefactor`) comes first.

Give each ticket its blocking edges: `blockedBy` holds the numbers of the tickets that must complete before it can start, only those that genuinely gate it. A ticket with none can start at once.

The exception is a **wide refactor**: one mechanical change (rename a column, retype a shared symbol) whose call sites spread across the whole codebase, so that no slice could land green. Sequence it as expand and contract, all its tickets carrying the same short name in `refactor`:

- `expand`: add the new form beside the old, so nothing breaks;
- `migrate`: one ticket per batch of call sites, sized by how far the change reaches (per package, per directory), each blocked by the expand, the checks staying green because the old form still exists;
- `contract`: delete the old form once no caller remains, blocked by every migrate ticket;
- `integrate`, only when even the batches cannot stay green alone: the tickets share an integration branch, and a final ticket, blocked by all the refactor's migrate and contract tickets, integrates and verifies. Say in the batches that green is promised only there.

Return the variable `tickets`, a list in dependency order (blockers first), each with:

- `number`: 1, 2, 3…; `title`: a short descriptive name; `kind`; `refactor` (empty outside a wide refactor);
- `delivers`: the end-to-end behaviour the ticket makes work, from the user's perspective, not a list of work per layer;
- `layers`, `demo`, `criteria` (acceptance criteria, one sentence each), `blockedBy`;
- `snippet`: normally empty. Only when a prototype in the source produced a snippet that encodes a decision more precisely than prose can (a state machine, reducer, schema, type shape): that snippet, trimmed to the decision, with a sentence saying it came from a prototype.

Name no specific file paths and quote no other code: they go stale fast.

Return `feature`, the feature's short name (two to five words), and `event`: `drafted`.

When `feedback` is there, the user saw the last breakdown (`tickets`) and asked for these changes. Make them, renumber as needed, keep the rest as it was.
