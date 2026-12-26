Work from request, source.md and codebase.md. When quizNotes is set, revise tickets as it asks and keep the rest.
Slices: each cuts a narrow but COMPLETE path through every layer (schema, API, UI, tests), not one layer; is demoable or verifiable on its own; fits in a single fresh context window. Any prefactoring goes first (kind `prefactor`).
Blocking edges: in blockedBy, the numbers of the tickets that must complete before this one can start, and only those; empty when it can start immediately.
Wide refactor (one mechanical change whose blast radius fans across the codebase, so no slice can land green): do not force it into a slice; sequence it as expand-contract, the tickets sharing one name in refactor. `expand` adds the new form beside the old; `migrate` moves the call sites in batches sized by blast radius (per package, per directory), one ticket each, blocked by the expand, CI green batch to batch; `contract` deletes the old form, blocked by every migrate. When the batches cannot stay green alone, keep the sequence but have them share an integration branch and all block a final `integrate` ticket that integrates and verifies; green is promised only there.
Fields: number is two digits from `01`, in dependency order (blockers first); refactor is empty outside a wide refactor; whatToBuild is the end-to-end behaviour from the user's perspective, not a layer-by-layer list; criteria are the acceptance criteria. featureSlug is a short kebab-case name.
Use the project's domain glossary vocabulary and respect the ADRs of the area. Avoid specific file paths and code snippets; the exception is a prototype's snippet that encodes a decision more precisely than prose (state machine, reducer, schema, type shape): inline its decision-rich parts and note that it came from a prototype.

## What to read

- `request` (a start parameter, through `read_data`): The plan, spec or conversation to break into tickets.
- `repository` (a start parameter, through `read_data`): The path of the codebase.
- the file `source.md` (`Read` it): The reference's full body and comments, or the conversation when no reference was passed.
- the file `codebase.md` (`Read` it): What the exploration found.
- the variable `tickets` (through `read_data`): The tickets in dependency order. It may be absent: then go on without it.
- the variable `quizNotes` (through `read_data`): What the user wants changed in the breakdown. It may be absent: then go on without it.

## What to produce

- Return the variable `tickets` through `submit_outputs`: The tickets in dependency order. A JSON list of objects with `number`, `title`, `kind`, `refactor`, `blockedBy`, `whatToBuild`, `criteria`.
- Return the variable `featureSlug` through `submit_outputs`: The feature's short kebab-case name. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `drafted`: The agent's breakdown passed the check. It needs `tickets`, `featureSlug`. The run checks: `size(outputs.tickets) > 0 && outputs.featureSlug == slug(outputs.featureSlug) && outputs.tickets.all(t, size(t.number) == 2 && trim(t.title) != "" && trim(t.whatToBuild) != "" && size(t.criteria) > 0 && size(outputs.tickets.filter(u, u.number == t.number)) == 1) && outputs.tickets.all(t, t.blockedBy.all(b, b < t.number && outputs.tickets.exists(u, u.number == b))) && outputs.tickets.filter(t, t.kind == "migrate").all(t, outputs.tickets.exists(u, u.kind == "expand" && u.refactor == t.refactor && u.number in t.blockedBy)) && outputs.tickets.filter(t, t.kind == "contract" || t.kind == "integrate").all(t, outputs.tickets.filter(u, u.kind == "migrate" && u.refactor == t.refactor).all(u, u.number in t.blockedBy))`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
