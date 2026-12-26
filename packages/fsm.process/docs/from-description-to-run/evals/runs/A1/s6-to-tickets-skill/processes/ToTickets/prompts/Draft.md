Read the work to break up: `reference.md` (when it is there, with its comments) and `conversation`.
Read `codebase.md` for the code's current state; when it is not there and `repo` is not empty, look
at the codebase yourself. Only read it.

Break the work into **tracer bullet** tickets (`kind`: `slice`):

- each cuts a narrow but COMPLETE path through every layer the work has (schema, API, UI, tests),
  named in `layers`: vertical, not a slice of one layer;
- a completed one is demoable or verifiable on its own;
- each fits in a single fresh context window;
- prefactoring (`kind`: `prefactor`) is done first: number those tickets before all others.

**A wide refactor is the exception**: one mechanical change whose blast radius fans across the whole
codebase, so that no vertical slice can land green. Sequence it as expand, migrate, contract, and give
its tickets the same name in `refactor`:

- `expand`: add the new form beside the old, so nothing breaks;
- `migrate`: move the call sites over in batches sized by blast radius (per package, per directory),
  one ticket per batch, each blocked by the expand;
- `contract`: delete the old form once no caller remains, blocked by every migrate batch;
- only when the batches cannot stay green alone: let them share an integration branch (say so in what
  they deliver) and add a final `verify` ticket, integrate and verify, blocked by every batch.

Give each ticket its blocking edges, `blockedBy`: only the tickets that genuinely gate it, an empty
list when it can start immediately. Number the tickets 1, 2, 3… with blockers first.

Write titles and descriptions in the project's domain glossary vocabulary, and respect its ADRs.
`delivers` is the end-to-end behaviour the ticket makes work, from the user's perspective, not a
layer-by-layer list. `criteria` are its acceptance criteria. Mark what the sources do not say with
"(assumption)". Avoid file paths and code snippets: they go stale. The exception is a snippet from a
prototype that states a decision more precisely than prose (a state machine, a reducer, a schema, a
type): put its decision-rich part in `snippet`, otherwise leave `snippet` empty.

When `feedback` is not empty, start from the last `tickets` and change what the user asked for. When
the check sent the breakdown back, change only what the reason names.

Return `tickets`, `feature` (a short slug of the work, such as `order-export`) and `event`: `drafted`.
