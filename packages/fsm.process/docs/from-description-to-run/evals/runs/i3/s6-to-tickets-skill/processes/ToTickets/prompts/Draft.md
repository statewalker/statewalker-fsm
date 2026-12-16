Read `context.md` (the work) and `notes.md` when it exists (glossary, ADRs, prefactors).

Break the work into tracer-bullet tickets:
- each cuts a narrow but complete path through every layer (schema, API, UI, tests), not one layer;
- each is demoable or verifiable on its own and fits in a single fresh context window;
- prefactoring comes first;
- a wide refactor (one mechanical change whose blast radius spans the codebase) is sequenced as
  expand–contract: an expand ticket, migrate batches sized by blast radius (each blocked by the
  expand), a contract ticket blocked by every batch; when batches cannot stay green alone, add a final
  integrate-and-verify ticket blocked by all of them.

Number the tickets from 1 in dependency order: every ticket's blockers are earlier tickets. Avoid file
paths and code snippets, except a prototype snippet that encodes a decision (say it came from a prototype).

Write `breakdown.md` as a numbered list; per ticket: **Title**, **Blocked by** (numbers, or "None"),
**What it delivers**. Return:
- `tickets`: `[{ "n": 1, "title": "...", "slug": "kebab-case", "blockedBy": [], "delivers": "...", "criteria": ["..."] }, ...]`
- `featureSlug`: the kebab-case slug of the feature
- `draftedRound`: the value of `round` (1 when it is absent).

When the user's `feedback` or a previous rejection is given, change the breakdown accordingly
(granularity, edges, merges, splits) and keep everything else.
