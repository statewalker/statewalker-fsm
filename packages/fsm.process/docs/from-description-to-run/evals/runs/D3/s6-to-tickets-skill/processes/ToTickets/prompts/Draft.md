Break the work in the request and source.md into tracer-bullet tickets. When feedback is set, revise tickets as it asks and keep the rest.

- Each ticket is a narrow but COMPLETE path through every layer (schema, API, UI, tests), never one layer alone; it is demoable or verifiable on its own and fits one fresh context window. Prefactoring comes first.
- blockedBy lists the ids of the tickets that must complete before it can start, and only those; [] when it can start at once.
- Exception, a wide refactor (one mechanical change breaking call sites across the whole codebase): sequence it as expand-contract. One ticket adds the new form beside the old; then one ticket per batch of call sites (per package or directory, by blast radius), each blocked by the expand and keeping CI green; a last ticket deletes the old form, blocked by every batch. When batches cannot stay green alone, keep the sequence on a shared integration branch, say so in the tickets, and have them all block a final integrate-and-verify ticket, the only one promising green.
- Use the project's glossary vocabulary and respect the ADRs in codebase.md.

Return tickets in dependency order, blockers first: id (`01`, `02`, ...), title (short and descriptive), slug (kebab-case), blockedBy, delivers (the end-to-end behaviour from the user's perspective, not a layer-by-layer list) and criteria (acceptance criteria). No file paths or code snippets, except the decision-rich part of a prototype's snippet that is more precise than prose, noted as coming from a prototype. Return featureSlug, a kebab-case name of the feature.

## What to read

- `request` (a start parameter, through `read_data`): The plan, spec or conversation context to break into tickets.
- the file `source.md` (`Read` it): The source of the work: the reference's full body and comments, or the conversation context.
- the file `codebase.md` (`Read` it): The current state of the code, its vocabulary, ADRs and prefactoring opportunities, explored now or noted earlier.
- the variable `tickets` (through `read_data`): The tickets in dependency order, with blocking edges by ticket id. It may be absent: then go on without it.
- the variable `feedback` (through `read_data`): What the user asks to change in the breakdown. It may be absent: then go on without it.

## What to produce

- Return the variable `tickets` through `submit_outputs`: The tickets in dependency order, with blocking edges by ticket id. A JSON list of objects with `id`, `title`, `slug`, `blockedBy`, `delivers`, `criteria`.
- Return the variable `featureSlug` through `submit_outputs`: The feature's kebab-case name. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `drafted`: The agent's breakdown passed the check. It needs `tickets`, `featureSlug`. The run checks: `size(outputs.tickets) > 0 && outputs.tickets.all(t, size(t.criteria) > 0 && outputs.tickets.filter(u, u.id == t.id).size() == 1 && t.blockedBy.all(b, b < t.id && outputs.tickets.exists(u, u.id == b)))`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
