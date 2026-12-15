Break the work in `context.md` into **tracer-bullet** tickets. Use the glossary terms and respect
the ADRs listed in `exploration.md` when it exists; any prefactoring it names comes first, as its
own ticket that the others are blocked by.

Rules for the slices:

- each slice cuts a narrow but COMPLETE path through every layer (schema, API, UI, tests): vertical,
  not a horizontal slice of one layer;
- a completed slice is demoable or verifiable on its own, and sized to fit a single fresh context
  window;
- a ticket is blocked only by tickets that genuinely gate it; a ticket with no blockers can start
  immediately; the edges never form a cycle.

**Wide refactors** (one mechanical change, such as renaming a column or retyping a shared symbol,
whose blast radius fans across the whole codebase) are the exception: sequence them as
expand–contract. One ticket expands (adds the new form beside the old); one ticket per migrate batch
sized by blast radius (per package or directory), each blocked by the expand; one contract ticket
(deletes the old form) blocked by every migrate batch. When even the batches cannot stay green
alone, add a final integrate-and-verify ticket blocked by all of them.

Avoid specific file paths and code snippets in tickets (exception: a prototype's snippet that
encodes a decision, trimmed and marked as coming from a prototype).

Write two files:

1. `tickets.json`: a JSON array, one object per ticket:
   `{ "id": "T1", "title": "...", "slug": "kebab-case", "blockedBy": ["T…"], "delivers": "the end-to-end behaviour, from the user's perspective", "criteria": ["acceptance criterion", "..."] }`.
   Ids are `T1`, `T2`, … and `blockedBy` lists only ids of this array.
2. `breakdown.md`: the numbered list shown to the user, one item per ticket in the same order:
   `1. **<Title>**: Blocked by: <numbers, or None>. What it delivers: <behaviour>.`

Return `featureSlug` (kebab-case name of the feature) and `draftedRound` = the number in the `round`
variable (1 when it is not given).

When a previous breakdown was sent back, change exactly what the reason asks for (merge, split, fix
an edge or a cycle) and keep the rest.
