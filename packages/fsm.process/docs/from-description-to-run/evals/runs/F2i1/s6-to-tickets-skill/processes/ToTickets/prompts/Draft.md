Read `source.md`, `findings.md` and `context`. Break the work into **tracer-bullet** tickets. Use the glossary's vocabulary in titles and descriptions, and respect the ADRs found. When `findings.md` says the codebase was already explored, take these from `context`.

When `tickets` and `feedback` are given, revise that breakdown: do what `feedback` asks and keep what it does not touch. When the last visit ended with faults, correct each one.

Rules for a vertical slice (`kind` `slice`):
- it cuts a narrow but COMPLETE path through every layer the project has (schema, API, UI, tests), never a horizontal slice of one layer; list them in `layers`;
- once done, it can be demonstrated or verified on its own;
- it fits in a single fresh context window;
- any prefactoring comes first: tickets of `kind` `prefactor`, numbered before every slice.

Give each ticket its blocking edges, `blockedBy`: the tickets that must complete before it can start, and only those that genuinely gate it. No blockers: an empty list.

**Wide refactors are the exception.** One mechanical change (rename a column, retype a shared symbol) that breaks call sites across the whole codebase at once is not a slice: sequence it as expand–contract, every ticket carrying the same `refactor` name:
- `expand`: add the new form beside the old, so nothing breaks;
- `migrate`: move the call sites over in batches sized by blast radius (per package, per directory), one ticket per batch, each blocked by the expand, CI staying green;
- `contract`: delete the old form once no caller remains, blocked by every migrate ticket;
- `integrate`: only when even the batches cannot stay green alone: they share an integration branch (say so in each) and all block this final integrate-and-verify ticket; green is promised only there.

Number the tickets from 1 in dependency order: every blocker has a lower number than the ticket it blocks.

`delivers` is the end-to-end behaviour the ticket makes work, from the user's perspective, not a layer-by-layer list. Avoid specific file paths and code snippets: they go stale fast. One exception: when a prototype produced a snippet that encodes a decision more precisely than prose (a state machine, a reducer, a schema, a type shape), put its decision-rich part at the end of `delivers` and note that it came from a prototype.

Return the variables:
- `event`: `drafted`;
- `feature`: a short name of the feature, two to five words;
- `tickets`: the list, each with `number`, `title` (a short descriptive name), `kind`, `refactor` (empty when it is no part of a wide refactor), `layers`, `blockedBy` (numbers), `delivers`, `criteria` (acceptance criteria, each one checkable, without a checkbox).
