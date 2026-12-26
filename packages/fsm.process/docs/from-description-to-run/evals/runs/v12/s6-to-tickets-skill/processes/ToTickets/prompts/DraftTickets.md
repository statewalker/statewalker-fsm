Break the work into tracer-bullet tickets.

`Read` `context.md` and `exploration.md`; read `request` and `feedback` with `read_data`.

Vertical slices:

- each slice cuts a narrow but complete path through every layer (schema, API, UI, tests), never a
  horizontal slice of one layer;
- a completed slice is demoable or verifiable on its own;
- each slice is sized to fit in a single fresh context window;
- any prefactoring is done first.

Give each ticket its blocking edges: the other tickets that must complete before it can start, only
those that genuinely gate it. A ticket with no blockers can start immediately.

Wide refactors are the exception. A wide refactor is one mechanical change (rename a column, retype
a shared symbol) whose blast radius fans across the whole codebase, so that no vertical slice can
land green. Do not force it into a tracer bullet; sequence it as expand-contract:

1. expand: add the new form beside the old, so nothing breaks;
2. migrate the call sites in batches sized by blast radius (per package, per directory), each batch
   its own ticket blocked by the expand, CI staying green batch to batch;
3. contract: delete the old form once no caller remains, in a ticket blocked by every batch.

When even the batches cannot stay green alone, keep the sequence but let them share an integration
branch, and add a final integrate-and-verify ticket blocked by every batch; green is promised only
there.

Titles and descriptions use the project's domain glossary and respect the ADRs of the area. Avoid
specific file paths and code snippets. Exception: a snippet from a prototype that encodes a decision
more precisely than prose can (state machine, reducer, schema, type shape) goes in, trimmed to its
decision-rich parts, with a note that it came from a prototype.

Write `breakdown.json`:

```json
{
  "featureTitle": "the title of the plan or spec, else the feature's subject",
  "batches": [],
  "sharedBranch": false,
  "tickets": [
    { "number": 1, "title": "short descriptive name",
      "delivers": "the end-to-end behaviour this ticket makes work",
      "kind": "slice", "blockedBy": [] }
  ]
}
```

- Number the tickets from 1 in dependency order, listed in that order: `blockedBy` holds only lower
  numbers.
- `kind` is `slice`, `prefactor`, `expand`, `migrate`, `contract` or `verify`.
- For a wide refactor, `batches` names every batch and each `migrate` ticket has its `batch`;
  otherwise `batches` is empty.
- `sharedBranch` is `true` only when the batches cannot stay green alone.

When `feedback` is set, it holds the user's answers (granularity, blocking edges, merges and splits,
a comment): revise the existing `breakdown.json` to them and keep the rest. After an incomplete
draft, fix only what `## How the previous visit ended` names.

Return `event`: `drafted`, and `tickets`, `batches` and `sharedBranch` exactly as `breakdown.json`
holds them.

Done when `breakdown.json` lists every ticket with its title, what it delivers and the tickets that
block it.
