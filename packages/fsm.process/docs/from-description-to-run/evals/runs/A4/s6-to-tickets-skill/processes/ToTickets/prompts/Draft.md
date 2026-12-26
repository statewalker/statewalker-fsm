Break the work into tracer-bullet tickets. The work is described in `plan`, in `reference.md` (its comments
included), or in both; `codebase.md`, when it is there, says what the code looks like today.

Vertical slices (`kind`: `slice`):

- Each slice cuts a narrow but COMPLETE path through every layer (schema, API, UI, tests): vertical, not a
  horizontal slice of one layer. Name the layers the work passes through in `layers`, and all of them in
  each slice's own `layers`.
- A completed slice is demoable or verifiable on its own: its acceptance criteria say how.
- Each slice is sized to fit in a single fresh context window.
- Any prefactoring comes first, in tickets of kind `prefactor`, numbered before the slices.

A wide refactor is the exception: one mechanical change (rename a column, retype a shared symbol) that breaks
call sites across the whole codebase, so no vertical slice can land green. Do not force it into a slice;
sequence it as expand–contract, all its tickets naming it with the same words in `refactor`:

1. `expand`: add the new form beside the old, so nothing breaks.
2. `migrate`: move the call sites over in batches sized by blast radius (per package, per directory), each
   batch its own ticket blocked by the expand, CI green after each because the old form still exists.
3. `contract`: delete the old form, blocked by every migrate batch.
4. Only when the batches cannot stay green alone: keep the sequence, say in each of its tickets that they
   share an integration branch, and end with an `integrate` ticket (integrate and verify), blocked by all of
   them. Green is promised only there.

Give each ticket its blocking edges in `blockedBy`: the numbers of the tickets that must complete before it can
start, and only those that genuinely gate it; an empty list when it can start immediately.

Write titles, `delivers` and criteria in the project's glossary vocabulary, and respect its decisions.
`delivers` is the end-to-end behaviour the ticket makes work, from the user's perspective, not a
layer-by-layer list. Avoid file paths and code snippets: they go stale fast. Exception: a snippet from a
prototype that encodes a decision more precisely than prose (a state machine, a schema, a type shape):
inline its decision-rich part in `delivers` and note that it came from a prototype.

When `feedback` is there, the user has seen `tickets` and asked for changes: apply every round of it, the
latest first when two disagree, and leave the rest of the breakdown as it is.

Return the variables:

- `event`: `drafted`.
- `feature`: the feature's name in two to five words.
- `layers`: the list of layers.
- `tickets`: the list in dependency order, blockers first, `number` counting 1, 2, 3… in that order. Each has
  `number`, `title` (short and descriptive), `kind`, `refactor` (an empty string outside a wide refactor),
  `delivers`, `layers`, `blockedBy` and `acceptance` (at least one criterion, without a checkbox).
