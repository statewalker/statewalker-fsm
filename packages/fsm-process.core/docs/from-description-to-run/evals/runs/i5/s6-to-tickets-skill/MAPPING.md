# MAPPING: to-tickets skill → process `ToTickets`

Source: `evals/scenarios/s6-to-tickets-skill/source.md` (an agent skill). One process, no children.

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 0 | "The issue tracker and triage label vocabulary should have been provided to you." | `CheckSetup` | decision (data: parameter `tracker`) |
| 0b | "If not, tell the user to run `/setup-matt-pocock-skills`." | `AskSetup` | a person's step: form `setup` with the notice; asked until usable (loop), declined = end `notConfigured` |
| 1 | "Work from whatever is already in the conversation context. If the user passes a reference (a spec path, an issue number or URL) as an argument, fetch it and read its full body and comments." | `Gather` | agent work → `context.md`; parameters `context` (the conversation) and `reference` |
| 2 | "If you have not already explored the codebase, do so to understand the current state of the code." | `NeedExplore` | decision (data: `repo` given and `explored` not true) |
| 2a | "Ticket titles and descriptions should use the project's domain glossary vocabulary, and respect ADRs in the area you're touching." / "Look for opportunities to prefactor the code…" | `Explore` | agent work → `exploration.md` (glossary terms, ADRs, prefactor opportunities) |
| 3 | "Break the work into **tracer bullet** tickets." + `<vertical-slice-rules>` + "Give each ticket its **blocking edges**" + "Wide refactors are the exception … expand–contract" | `Draft` | agent work → `breakdown.md`, `tickets.json`, `featureSlug`, `draftedRound`. The slice rules and the expand–contract sequencing are the order/content of this step, not steps of their own |
| 3a | "numbered from `01` in dependency order (blockers first)" / "publish … in dependency order (blockers first)" | `Order` | code (engine): checks every blocker exists and the edges have no cycle, computes the dependency order; a bad graph is sent back to `Draft` (bounded loop, 3 tries → `failed`) |
| 4 | "Present the proposed breakdown as a numbered list … Ask the user: granularity / blocking edges / merge or split. Iterate until the user approves the breakdown." | `Quiz` | a person's step: form `breakdown` (decision `approve` / `revise` + feedback), `revise` → `Draft` (loop); declined = end `cancelled` |
| 5 | "Publish the approved tickets. **How** depends on the tracker…" | `PublishRoute` | decision (data: `tracker.kind`) |
| 5a | "**Local files** → write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md` … Use the per-ticket file template" | `WriteLocal` | code: writes the files as output files of the run (the user's project), `publishedFiles` |
| 5b | "**A real issue tracker** → publish one issue per ticket in dependency order … native blocking relationship … sub-issue … `ready-for-agent` triage label" | `PublishTracker` | agent work on the tracker (parameter `tracker.doc`, the tracker doc) → `published.md`, `issueIds` |
| – | "Work the **frontier**: any ticket whose blockers are all done. For a purely linear chain that means top to bottom." | – | order of `PublishTracker`/`WriteLocal` (dependency order), and otherwise the order of working the tickets after publication: `out of scope` |
| – | "Do NOT close or modify any parent issue." | `PublishTracker` | a constraint in its prompt; checked on the real path (`fixtures/tracker/issues/7.json` unchanged) |
| – | "In either form, avoid specific file paths or code snippets … Exception: if a prototype produced a snippet …" | `Draft` | content rule of the tickets (prompt) |
| – | `disable-model-invocation: true` | – | the source's own runtime: `out of scope` |

### Required contents (one row per item)

| Item | Carried by | Written by |
| --- | --- | --- |
| ticket Title | `tickets.json[].title` | `Draft` |
| ticket Blocked by | `tickets.json[].blockedBy` (draft ids) → numbers in `order` | `Draft`, `Order` |
| ticket What it delivers / What to build | `tickets.json[].delivers` | `Draft` |
| ticket acceptance criteria | `tickets.json[].criteria` | `Draft` |
| ticket Status `ready-for-agent` | local file template / tracker label (`tracker.readyLabel`, fallback `ready-for-agent`) | `WriteLocal` / `PublishTracker` |
| ticket Parent (sub-issue) | `reference` when it is an issue → `parentIssue` in `context.md` | `Gather` → `PublishTracker` |
| feature slug | `featureSlug` | `Draft` |
| numbered list shown to the user | `breakdown.md` | `Draft` (shown by `Quiz`) |
| glossary / ADRs / prefactor opportunities | `exploration.md` | `Explore` |

## Ends

| End (root event) | How |
| --- | --- |
| `published` | `WriteLocal` (local files) or `PublishTracker` (tracker) |
| `notConfigured` | `AskSetup` declined (the user did not set the tracker up) |
| `cancelled` | `Quiz` declined |
| `failed` | `Gather` failed (nothing to break down / reference unreadable); `Order` sent back 3 times; `Draft` failed/timed out; `PublishTracker` failed |

`Explore` failing is not an end: exploring is optional, so the work continues to `Draft` without `exploration.md`.

## Loops

| Loop | Bound |
| --- | --- |
| `AskSetup` → `AskSetup` (`unusable`: a real tracker without its doc) | person-driven, unbounded; decline leaves |
| `Quiz` → `Draft` (`revise`) | person-driven ("iterate until the user approves"), unbounded; decline leaves |
| `Order` → `Draft` (`invalid`: unknown blocker or cycle) | no person: 3 tries, reset by `Quiz` `revise`, then `failed` |

## Outside resources

| Resource | Parameter | Fake |
| --- | --- | --- |
| The conversation context | `context` (text) | given in path params |
| A reference (spec path, issue number) | `reference` | an issue in the fake tracker (`issue 7`) |
| The codebase | `repo` (+ `explored`: already explored) | `fixtures/repo` (glossary, an ADR), built by `fixtures/setup.sh` |
| Tracker config + triage labels (from `/setup-matt-pocock-skills`) | `tracker` = `{ kind: "local" \| "tracker", doc?, readyLabel? }` | `fixtures/tracker/` (TRACKER.md describes the operations; issues as JSON files) |
| The user's project (local ticket files) | – | output files of the run under `.scratch/…` |
| The `/setup-matt-pocock-skills` skill | – | named in the `AskSetup` notice only |

## Goals

Root outcome: "The approved tickets are published to the configured tracker, each with its blocking edges, in dependency order; or the process says why not."

- "the tracker is configured" → `CheckSetup`, `AskSetup`
- "the context is known (conversation + reference)" → `Gather`
- "titles use the domain vocabulary, respect ADRs, prefactoring first" → `NeedExplore`, `Explore`, `Draft`
- "tracer-bullet tickets with blocking edges (expand–contract for wide refactors)" → `Draft`
- "edges reference real tickets, no cycle, dependency order" → `Order`
- "approved by the user" → `Quiz`
- "published to the configured tracker" → `PublishRoute`, `WriteLocal`, `PublishTracker`
