Break the work described in `gathered.md` into **tracer bullet** tickets.

- Each slice cuts a narrow but COMPLETE path through every layer (schema, API, UI, tests): vertical, NOT a
  horizontal slice of one layer.
- A completed slice is demoable or verifiable on its own.
- Each slice is sized to fit in a single fresh context window.
- Any prefactoring is done first.

Give each ticket its **blocking edges**: the other tickets that must complete before it can start. A ticket
with no blockers can start immediately. Keep only edges that genuinely gate a ticket.

**Wide refactors are the exception.** A wide refactor is one mechanical change (rename a column, retype a
shared symbol) whose blast radius fans across the whole codebase, so that no vertical slice can land green.
Sequence it as expand–contract: first add the new form beside the old; then migrate the call sites in
batches sized by blast radius (per package, per directory), each batch its own ticket blocked by the expand,
CI staying green batch to batch; finally delete the old form in a ticket blocked by every migrate batch.
When even the batches cannot stay green alone, keep the sequence, let them share an integration branch, and
add a final integrate-and-verify ticket blocked by all of them; green is promised only there.

Use the project's domain glossary vocabulary and respect the ADRs of the area. Avoid specific file paths and
code snippets, which go stale; the exception is a prototype snippet that encodes a decision more precisely
than prose (keep only its decision-rich parts and say it came from a prototype).

When `feedback` is not empty, the user sent the previous breakdown (`tickets`) back: change it as asked and
keep what was not questioned.

Return `event`: `drafted`, and `tickets`, in dependency order (blockers first). Each ticket has:

- `id`: its two-digit number, `"01"`, `"02"`, …, unique in the list;
- `title`: a short descriptive name;
- `delivers`: the end-to-end behaviour it makes work, from the user's perspective;
- `acceptanceCriteria`: at least one checkable criterion;
- `blockedBy`: the ids of the tickets that block it, each lower than its own; empty when there is none.
