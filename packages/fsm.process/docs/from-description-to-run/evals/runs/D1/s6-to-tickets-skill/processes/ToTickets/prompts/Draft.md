Break the work described in the conversation (and referenceText when present) into tickets, using explorationNotes. When feedback is set, revise the existing tickets to apply it and keep the rest.

Slices (kind slice):
- Each cuts a narrow but COMPLETE path through every layer (schema, API, UI, tests), never one layer.
- Completed, it is demoable or verifiable on its own.
- It fits in a single fresh context window.
- Any prefactoring comes first, in tickets of kind prefactor.

A wide refactor (one mechanical change whose call sites span the codebase, so no slice can land green) is not a slice; sequence it as expand-contract:
- expand: add the new form beside the old.
- migrate: move the call sites in batches sized by blast radius (per package, per directory), one ticket each, blocked by the expand; CI stays green batch to batch.
- contract: delete the old form, blocked by every migrate batch.
- When the batches cannot stay green alone, keep the sequence, say in each ticket that it shares an integration branch, and add an integrate ticket they all block, which integrates and verifies; green is promised only there.

For each ticket give:
- number: two digits from 01, blockers before what they block.
- slug, and a short descriptive title.
- blockedBy: the numbers of only the tickets that genuinely gate it; empty when it can start immediately.
- whatToBuild: the end-to-end behaviour it makes work, from the user's perspective, not layer by layer.
- criteria: its acceptance criteria.

Use the glossary's terms and respect the ADRs. Avoid file paths and code snippets, except a prototype's snippet that encodes a decision more precisely than prose (state machine, reducer, schema, type shape): inline its decision-rich parts and note that it came from a prototype.

## What to read

- `conversation` (a start parameter, through `read_data`): The conversation so far: the plan or spec to break down, and any instructions. Empty when only a reference is given.
- `repository` (a start parameter, through `read_data`): The path of the project's repository.
- the variable `referenceText` (through `read_data`): The full body and comments of the reference the user passed. It may be absent: then go on without it.
- the variable `explorationNotes` (through `read_data`): What was found in the codebase: the notes passed in, or the exploration's, under the headings Current state, Glossary, ADRs and Prefactoring; empty until explored.
- the variable `feedback` (through `read_data`): What the user asks to change in the breakdown. It may be absent: then go on without it.
- the variable `tickets` (through `read_data`): The tickets in dependency order, numbered from 01; blockedBy holds the numbers of the tickets that must complete first. It may be absent: then go on without it.

## What to produce

- Return the variable `tickets` through `submit_outputs`: The tickets in dependency order, numbered from 01; blockedBy holds the numbers of the tickets that must complete first. A JSON list of objects with `number`, `slug`, `title`, `kind`, `blockedBy`, `whatToBuild`, `criteria`.
- Return the variable `featureSlug` through `submit_outputs`: A short slug naming the feature. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `drafted`: The planner's breakdown passed the check. It needs `tickets`, `featureSlug`. The run checks: `size(outputs.tickets) > 0 && outputs.tickets.exists(t, t.number == "01") && outputs.tickets.all(t, size(outputs.tickets.filter(u, u.number == t.number)) == 1 && size(t.number) == 2 && trim(t.title) != "" && trim(t.whatToBuild) != "" && size(t.criteria) > 0 && t.blockedBy.all(b, b < t.number && outputs.tickets.exists(u, u.number == b)) && (t.kind != "migrate" || outputs.tickets.exists(e, e.kind == "expand" && e.number in t.blockedBy)) && (t.kind != "contract" || outputs.tickets.exists(e, e.kind == "migrate" && e.number in t.blockedBy)))`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
