# MAPPING: to-tickets → process `ToTickets`

Source: `evals/scenarios/s6-to-tickets-skill/source.md` (an agent skill, `to-tickets`).
One process, `ToTickets`, no children (the tickets are drafted and published as one list; nothing in the
source runs per ticket at the same time).

## Start parameters (outside resources and what the caller already has)

| parameter | from the source | note |
| --- | --- | --- |
| `request` (required) | "Break a plan, spec, or the current conversation"; "Work from whatever is already in the conversation context" | the skill is started with words: they are the request (the plan / the conversation) |
| `reference` (optional) | "If the user passes a reference (a spec path, an issue number or URL) as an argument" | `docs/specs/<x>.md` in `repo`, or `#<n>` on the tracker |
| `repo` (required) | "Explore the codebase", "domain glossary vocabulary", "ADRs" | the codebase, a folder (fake: `fixtures/repo`) |
| `tracker` (optional) | "The issue tracker … should have been provided to you" | `local` or `github`; missing → asked (row 0) |
| `trackerPath` (optional) | "A real issue tracker (GitHub, Linear, …)" | the tracker's folder with its CLI `tracker` (fake: `fixtures/tracker`); needed for `github` and for an issue reference. `add`-style setup is the caller's |
| `readyLabel` (default `ready-for-agent`) | "Apply the `ready-for-agent` triage label unless instructed otherwise"; "triage label vocabulary" | the label vocabulary's ready label; default is the source's value |
| `codebaseNotes` (optional) | "If you have not already explored the codebase" | what the caller already knows of the codebase: given → no exploration |

## Stages

| # | source (quoted) | state | kind |
| --- | --- | --- | --- |
| 0a | "The issue tracker and triage label vocabulary should have been provided to you." | `Configured` | decision on data: `given` / `missing` (`tracker` is `local`, or `github` with `trackerPath`) |
| 0b | "If not, tell the user to run `/setup-matt-pocock-skills`." | `AskSetup` | person's step: a form whose message is the notice; asks tracker kind (+ path for github). Decline → end `notConfigured` (patterns.md, "A notice that does not stop the work"); github without a path → asked again (loop L3) |
| 1 | "Work from whatever is already in the conversation context. If the user passes a reference (a spec path, an issue number or URL) as an argument, fetch it and read its full body and comments." | `Gather` | agent work: writes `context.md` (the request + the reference's full body and comments), `referenceKind` (`none`/`spec`/`issue`), `parentIssue` when the reference is an issue. A reference it cannot read → writes nothing → `failed` |
| 2a | "If you have not already explored the codebase" | `ExploreNeeded` (engine) | decision on data: `codebaseNotes` given → `skip`, else `explore` |
| 2b | "do so to understand the current state of the code. Ticket titles and descriptions should use the project's domain glossary vocabulary, and respect ADRs in the area you're touching. Look for opportunities to prefactor the code…" | `Explore` | agent work: `exploration.md` with `## Glossary`, `## ADRs`, `## Prefactoring` |
| 3 | "Break the work into tracer bullet tickets." + `<vertical-slice-rules>` (complete path through every layer; demoable on its own; fits a single fresh context window; prefactoring first) + "Give each ticket its blocking edges" + "Wide refactors are the exception … expand–contract … migrate … in batches … each batch its own ticket blocked by the expand … contract … blocked by every migrate batch … integrate-and-verify ticket" + "avoid specific file paths or code snippets … Exception: … prototype" | `Draft` | agent work, one checklist: `breakdown.md` (numbered list: Title, Blocked by, What it delivers), `tickets` (the structured list), `slug` (feature slug) |
| 3c | (engine) "numbered from 01 in dependency order (blockers first)", "Any prefactoring should be done first", "contract … blocked by every migrate batch", "each batch … blocked by the expand" | `Draft` trigger | check: numbers 1..N, every blocker has a smaller number (so no cycle), prefactor tickets before all others, migrate ← expand, contract ← every migrate, every ticket has a title, what it delivers and ≥1 acceptance criterion, slug is kebab-case. Fails → sent back to `Draft` (loop L2, bounded: `failed` on the 3rd failed check) |
| 4 | "Present the proposed breakdown as a numbered list. For each ticket, show: Title / Blocked by / What it delivers. Ask the user: granularity … blocking edges … merged or split?" | `Quiz` | person's step: form `breakdown` showing `breakdown.md`; `decision` approve / revise + `feedback` |
| 4b | "Iterate until the user approves the breakdown." | `Quiz` → `Draft` | loop L1 (person-driven, unbounded): revise sends `feedback` as the reason; revise without feedback → asked again (`unclear`, loop L1b) |
| 5a | "How depends on the tracker … configured" | `Route` (engine) | decision on data: `local` / `github` |
| 5b | "Local files → write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, numbered from 01 in dependency order (blockers first). Each file's "Blocked by" lists the numbers/titles … Use the per-ticket file template … never a single combined file." | `WriteFiles` | code: one output file per ticket from `tickets` (template filled in code), variable `written` (the paths) |
| 5c | "A real issue tracker → publish one issue per ticket in dependency order (blockers first) … native blocking relationship … otherwise set each ticket's "Blocked by" … If the source was an existing issue, make each ticket its sub-issue … Apply the `ready-for-agent` triage label unless instructed otherwise" + `<issue-template>` | `PublishIssues` | agent work on the tracker (`Bash` + the tracker's CLI): creates issues, native `block` links, `sub` links when `parentIssue`, the label; writes `published.md` (the ids and links it made), variable `issueIds` (ticket number → issue id). Check fails at once (outside effect) → `failed` |
| 5d | "Work the **frontier**: any ticket whose blockers are all done. For a purely linear chain that means top to bottom." | order of 5b/5c | an ordering sentence: publish in number order, which (3c) is a topological order |
| 5e | "Do NOT close or modify any parent issue." | `PublishIssues` prompt; real path checks the tracker log | forbidden operation (`close`, `edit` of the parent) |
| — | "disable-model-invocation: true" | out of scope | the source's runtime (only the user may invoke it) |
| — | "Each slice is sized to fit in a single fresh context window" | `Draft` checklist | a rule on the tickets' size for their later workers (not the source's own runtime): kept as a drafting rule, judged by the person in `Quiz`, not checked by code |
| — | "keep CI green batch to batch" / "share an integration branch … final integrate-and-verify ticket" | `Draft` checklist | `kind: integrate` ticket blocked by every migrate batch; when present the contract (if any) is after it |

## Outcome data carried to the steps that write them

| required content | carried by | written by |
| --- | --- | --- |
| ticket title | `tickets[i].title` | `Draft` → `WriteFiles` / `PublishIssues` |
| blocked by | `tickets[i].blockedBy` (numbers) | `Draft` → file "Blocked by" line / native `block` links |
| what to build / delivers | `tickets[i].delivers` | `Draft` → "What to build" |
| acceptance criteria | `tickets[i].criteria` | `Draft` → checkbox list |
| status / label | `readyLabel` | `WriteFiles` (Status line) / `PublishIssues` (label) |
| parent | `parentIssue` | `Gather` → `PublishIssues` (sub-issue link) |
| feature slug | `slug` | `Draft` → `WriteFiles` folder |
| glossary vocabulary, ADRs, prefactor | `exploration.md` or `codebaseNotes` | `Explore` → `Draft` |

## Ends

| end | what the source requires of it | routes in |
| --- | --- | --- |
| `published` | every approved ticket published, numbered from 01 in dependency order; local: one file per ticket under `.scratch/<slug>/issues/`, filled template, Status `ready-for-agent`; tracker: one issue per ticket, blockers first, native blocking links, sub-issues of the parent when the source was an issue, label applied, parent not closed or modified | `WriteFiles:published`, `PublishIssues:published` |
| `notConfigured` | the user was told to run `/setup-matt-pocock-skills` (the form's message) | `AskSetup` declined |
| `cancelled` (pattern) | nothing published | `Quiz` declined (the source's only end is a success: a new `cancelled` end, patterns.md) |
| `failed` (engine) | nothing published (or, for `PublishIssues`, a publish that does not cover every ticket) | `Gather`, `Explore`, `Draft`, `PublishIssues` failed / timedOut; `Draft` check bound |

## Loops

- L1: `Quiz` revise → `Draft` → `Quiz` (person-driven, unbounded: "iterate until the user approves").
- L1b: `Quiz` revise without feedback → `Quiz` (asked until given).
- L2: `Draft` check fails → `Draft` (no person: bounded, `tries`, `failed` on the 3rd failed check; reset to 0 by `Explore`/`ExploreNeeded`/`Quiz` entering it).
- L3: `AskSetup` github without a path → `AskSetup` (asked until given).

## People

- the user (`user` role): `AskSetup`, `Quiz`. No one else is named.

## Outside resources

- the codebase (`repo`) → fake `fixtures/repo` (glossary `CONTEXT.md`, `docs/adr/`, `docs/specs/`).
- the issue tracker (`trackerPath`) → fake `fixtures/tracker` (a CLI `tracker` logging every operation to `log.jsonl`).
- `/setup-matt-pocock-skills`: another skill, only named in a notice (the user runs it), not called.
- the conversation context → `request`.

## Goals

Root outcome: "The approved tickets are published to the configured tracker, each with its blocking edges, numbered in dependency order."

- the tracker is configured → `Configured`, `AskSetup`
- the work's context is read (request + reference body and comments) → `Gather`
- the codebase's vocabulary, ADRs and prefactor opportunities are known → `ExploreNeeded`, `Explore`
- the tickets are vertical slices (or expand–contract) with blocking edges, numbered blockers first → `Draft` (and its check)
- the user approved the breakdown → `Quiz`
- the tickets are published to the configured tracker → `Route`, `WriteFiles`, `PublishIssues`
