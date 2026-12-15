# MAPPING: to-tickets → process `ToTickets`

Source: `evals/scenarios/s6-to-tickets-skill/source.md` (an agent skill). One process, no children.

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 1 | "The issue tracker and triage label vocabulary should have been provided to you." | parameters `tracker` (`local` / `github` / `linear`), `trackerLocation`, `readyLabel`; `Configure` | decision (data) |
| 2 | "If not, tell the user to run `/setup-matt-pocock-skills`." | `AskTracker`: a form whose message carries the notice; decline → end `notConfigured`; an unusable answer (a real tracker without a location) → `unusable`, back to `AskTracker` | person's step (asked until given) |
| 3 | "Work from whatever is already in the conversation context." | parameter `context` (the conversation's text) → input of `Gather` | agent work |
| 4 | "If the user passes a reference (a spec path, an issue number or URL) as an argument, fetch it and read its full body and comments." | parameter `reference` (`#<id>` on the tracker, or a spec path under `repo`); `Gather` writes `context.md`, `featureSlug`, `parentIssue` | agent work |
| 5 | "If you have not already explored the codebase, do so … (optional)" | parameter `repo`; `Scope` routes `explore` when `repo` is given, `skip` otherwise | decision (data) |
| 6 | "Ticket titles and descriptions should use the project's domain glossary vocabulary, and respect ADRs in the area you're touching." | `Explore` writes `exploration.md` section "Glossary" and "ADRs"; `Draft` prompt demands the vocabulary | agent work |
| 7 | "Look for opportunities to prefactor the code … Make the change easy, then make the easy change." | `Explore` writes `exploration.md` section "Prefactoring" | agent work |
| 8 | "Break the work into tracer bullet tickets." / vertical-slice-rules (every layer, demoable, one context window) | `Draft`: `tickets` variable + `breakdown.md`; checklist in the prompt | agent work |
| 9 | "Any prefactoring should be done first" | `Draft` checklist; `CheckEdges` (engine): a `prefactor` ticket has a lower number than every non-prefactor ticket | agent work + code check |
| 10 | "Give each ticket its blocking edges … A ticket with no blockers can start immediately." | `tickets[].blockedBy` | agent work |
| 11 | "Wide refactors … sequence it as expand–contract": expand first, migrate batches each blocked by expand, contract blocked by every migrate; integration branch → final integrate-and-verify ticket blocked by all batches | `Draft` checklist (`kind`: expand / migrate / contract / integrate); `CheckEdges` (engine) checks the edges | agent work + code check |
| 12 | (engine) "numbered from `01` in dependency order (blockers first)" implies an order with no cycle | `CheckEdges`: every blocker exists and has a lower number; else `tangled` back to `Draft` with the reason, bounded at 3 tries → `failed` | code (bounded loop, no person) |
| 13 | "Present the proposed breakdown as a numbered list. For each ticket, show: Title, Blocked by, What it delivers" | `Draft` writes `breakdown.md` in that shape; `Quiz` shows it | agent work / person's step |
| 14 | "Ask the user: granularity? blocking edges correct? merged or split?" | `Quiz`: form `breakdown` (decision approve / revise + feedback), message lists the three questions | person's step |
| 15 | "Iterate until the user approves the breakdown." | `Quiz` `revise` → `Draft` (feedback as the reason); decline → end `cancelled` (source names no end) | loop (person-driven, unbounded) |
| 16 | "Publish the approved tickets. How depends on the tracker" | `PublishRoute`: `local` / `remote` | decision (data) |
| 17 | "Local files → write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, numbered from 01 … Use the per-ticket file template" | `PublishLocal` (handler) writes the files from `tickets`, variable `published` | code |
| 18 | "A real issue tracker → publish one issue per ticket in dependency order … native blocking relationship … otherwise Blocked by" | `PublishTracker` (agent, `Bash`/`Read`/`Write` on `trackerLocation`), `issueIds` | agent work (outside system) |
| 19 | "If the source was an existing issue, make each ticket its sub-issue" | `PublishTracker` checklist, input `parentIssue` | agent work |
| 20 | "Apply the `ready-for-agent` triage label unless instructed otherwise" | parameter `readyLabel` (fallback `ready-for-agent` in code/prompt) | agent work / code |
| 21 | "Work the **frontier**: any ticket whose blockers are all done." | order of `PublishTracker`/`PublishLocal` (blockers first): an order, not a step | order |
| 22 | "Do NOT close or modify any parent issue." | `PublishTracker` checklist; real path checks the parent issue file unchanged | agent work (constraint) |
| 23 | local template: What to build / Blocked by / Status / criteria | `PublishLocal` renders it from `tickets[].delivers`, `blockedBy`, `criteria` | code |
| 24 | issue template: Parent / What to build / Acceptance criteria / Blocked by (omitted with native edges) | `PublishTracker` prompt | agent work |
| 25 | "avoid specific file paths or code snippets … Exception: a prototype snippet" | `Draft` checklist | agent work (constraint) |
| 26 | `disable-model-invocation: true` (front matter) | out of scope (the source's own runtime) | out of scope |

## Ends

- `published`: from `PublishLocal` (local files) or `PublishTracker` (tracker issues).
- `notConfigured`: the person declined `AskTracker` (the source's own condition: tracker not provided).
- `cancelled`: the person declined `Quiz` (the source names no end for it).
- `failed`: `Gather` could not read the reference / had nothing to work from; `CheckEdges` gave up after 3 tangled drafts; `Draft` / `Explore` / `PublishTracker` agent failed; `timedOut` of `Draft` goes where `failed` goes.

## Loops

- `AskTracker` → `unusable` → `AskTracker` (asked until given; person-driven).
- `Draft` → `CheckEdges` → `tangled` → `Draft` (bounded: 3 tries, reset by `Scope` and by `Quiz` revise).
- `Draft` → `CheckEdges` → `Quiz` → `revise` → `Draft` (person-driven, unbounded).

## People

- The user: `AskTracker` (tracker configuration), `Quiz` (approve or revise the breakdown). Both ask the same role `user`.

## Outside resources

- The codebase (`repo`, a directory): read by `Explore` and (for a spec path) by `Gather`. Fake: `fixtures/repo/` (glossary, ADR, specs).
- The issue tracker (`trackerLocation`): written by `PublishTracker`; read by `Gather` for `#<id>`. Fake: `fixtures/tracker/` (a folder of JSON issues with a README that states the operations).
- `/setup-matt-pocock-skills`: another skill, only named in the notice (not run).
- The conversation: parameter `context` (text).

## Goals

Root outcome: "The approved tickets, each with its blocking edges, are published to the configured tracker."

- "the tracker is configured" → `Configure`, `AskTracker`.
- "the work is understood (context, glossary, ADRs, prefactoring)" → `Gather`, `Scope`, `Explore`.
- "tickets are tracer-bullet slices with blocking edges, blockers first" → `Draft`, `CheckEdges`.
- "the user approved the breakdown" → `Quiz`.
- "published to the configured tracker" → `PublishRoute`, `PublishLocal`, `PublishTracker`.
