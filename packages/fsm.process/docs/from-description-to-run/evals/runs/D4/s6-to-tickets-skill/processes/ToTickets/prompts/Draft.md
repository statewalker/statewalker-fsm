Break the work in the conversation and sourceText (when present) into tracer-bullet tickets. When feedback is set, revise tickets to answer it, keeping what it does not question.

Vertical slices (kind slice): each cuts a narrow but COMPLETE path through every layer (schema, API, UI, tests), not one layer; is demoable or verifiable on its own; fits in a single fresh context window. Put any prefactoring (kind prefactor) first.

A wide refactor (one mechanical change whose blast radius fans across the codebase, so no vertical slice can land green) is the exception: sequence it as expand-contract. One expand ticket adds the new form beside the old; migrate tickets move the call sites in batches sized by blast radius (per package, per directory), each blocked by the expand and keeping CI green; one contract ticket deletes the old form, blocked by every migrate ticket. When the batches cannot stay green alone, keep the sequence but let them share an integration branch, said in the tickets, and have them all block a final verify ticket that integrates and verifies: green is promised only there.

Number the tickets from 1 in dependency order, blockers first. blockedBy lists only the tickets that must complete before this one can start; empty when it can start immediately. delivers is the end-to-end behaviour the ticket makes work, from the user's perspective, not a layer-by-layer list. Use the glossary's vocabulary and respect the ADRs. Avoid file paths and code snippets; the exception is a prototype's snippet that encodes a decision more precisely than prose: inline its decision-rich part in delivers and note it came from a prototype.

## What to read

- `conversation` (a start parameter, through `read_data`): The conversation so far: the plan, the decisions and what is asked.
- `repository` (a start parameter, through `read_data`): The folder of the project's repository.
- the variable `sourceText` (through `read_data`): The referenced spec or issue: its full body and comments. It may be absent: then go on without it.
- the variable `codeNotes` (through `read_data`): What the exploration found: the code's current state, the glossary's terms, the ADRs of the area, and the prefactoring opportunities. Markdown, under the headings ## Current state, ## Glossary, ## ADRs and ## Prefactoring. It may be absent: then go on without it.
- the variable `tickets` (through `read_data`): The tickets in dependency order: number (from 1), title, kind, blockedBy (numbers of the blocking tickets), delivers (the end-to-end behaviour it makes work) and acceptance criteria. It may be absent: then go on without it.
- the variable `feedback` (through `read_data`): The user's answers on granularity, blocking edges, merges and splits. It may be absent: then go on without it.

## What to produce

- Return the variable `tickets` through `submit_outputs`: The tickets in dependency order: number (from 1), title, kind, blockedBy (numbers of the blocking tickets), delivers (the end-to-end behaviour it makes work) and acceptance criteria. A JSON list of objects with `number`, `title`, `kind`, `blockedBy`, `delivers`, `criteria`.
- Return the variable `featureSlug` through `submit_outputs`: A short kebab-case name of the feature. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `drafted`: The planner's tickets passed the check. It needs `tickets`, `featureSlug`. The run checks: `size(outputs.tickets) > 0 && outputs.tickets.all(t, trim(t.title) != "" && trim(t.delivers) != "" && size(t.criteria) > 0 && size(outputs.tickets.filter(u, u.number <= t.number)) == int(t.number) && t.blockedBy.all(b, b >= 1 && b < t.number)) && outputs.tickets.filter(t, t.kind == "prefactor").all(p, outputs.tickets.filter(t, t.kind != "prefactor").all(t, p.number < t.number)) && outputs.tickets.filter(t, t.kind == "migrate").all(m, outputs.tickets.exists(e, e.kind == "expand" && e.number in m.blockedBy)) && outputs.tickets.filter(t, t.kind == "contract").all(c, outputs.tickets.exists(m, m.kind == "migrate" && m.number in c.blockedBy))`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
