Break the plan into **tracer-bullet** tickets. The plan is in `source.md` when that file exists, and in the variable `conversation`. What is known of the code is in `codebase.md` when that file exists, else in `conversation`; you may read more in the repository folder `repo`, and change nothing there.

When `feedback` is given, the user has seen the breakdown in `tickets` and asked for those changes: start from that breakdown, make every change asked, and keep the rest.

## Vertical slices

- Each slice cuts a narrow but COMPLETE path through every layer (schema, API, UI, tests): vertical, not a horizontal slice of one layer.
- A completed slice is demoable or verifiable on its own.
- Each slice is sized to fit in a single fresh context window.
- Any prefactoring is done first. Look for it: "Make the change easy, then make the easy change."

Give each ticket its blocking edges: the other tickets that must complete before it can start, and only those that genuinely gate it. A ticket with no blockers can start immediately.

## Wide refactors, the exception

A wide refactor is one mechanical change (rename a column, retype a shared symbol) whose blast radius fans across the whole codebase, so that a single edit breaks thousands of call sites and no vertical slice can land green. Do not force it into a slice; sequence it as expand–contract:

1. `expand`: add the new form beside the old, so nothing breaks.
2. `migrate`: move the call sites over in batches sized by blast radius (per package, per directory), each batch its own ticket blocked by the expand. CI stays green from batch to batch, because the old form still exists.
3. `contract`: delete the old form once no caller remains, blocked by every migrate batch.

Only when even the batches cannot stay green alone, keep the sequence but let the tickets share an integration branch: give the batches one `branch` name, and add a final `verify` ticket (integrate and verify) with the same `branch`, blocked by every ticket on it. Say in each `build` text which branch it lands on, and that green is promised only at the verify ticket.

## Wording

- Titles and texts use the project's domain glossary, and respect the ADRs in the area touched.
- No specific file paths and no code snippets: they go stale fast. One exception: when a prototype produced a snippet that encodes a decision more precisely than prose can (a state machine, a reducer, a schema, a type shape), put it in `build`, trimmed to the parts that hold the decision, and note briefly that it came from a prototype.

## What to return

- `feature`: a short name for the whole work (a few words).
- `layers`: the layers of this project that the work passes through, tests included, such as `["schema", "api", "ui", "tests"]`.
- `tickets`: a list in dependency order, blockers first. Each ticket has every one of these fields:
  - `number`: 1, 2, 3… without a gap;
  - `title`: a short descriptive name;
  - `kind`: `slice`, `prefactor`, `expand`, `migrate`, `contract` or `verify`;
  - `refactor`: the short name of the wide refactor an `expand`, `migrate`, `contract` or `verify` ticket belongs to; else `""`;
  - `branch`: the shared integration branch; else `""`;
  - `blockedBy`: the numbers of the tickets that gate it, all smaller than its own; `[]` when it can start immediately;
  - `layers`: the layers it passes through, in the words of the list above (a slice: all of them);
  - `build`: the end-to-end behaviour this ticket makes work, from the user's perspective, not a layer-by-layer list;
  - `criteria`: its acceptance criteria, one sentence each, that can be checked once this ticket and its blockers are done.

Prefactor tickets are numbered before all the others.
