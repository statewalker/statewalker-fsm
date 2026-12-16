# MAPPING: `to-tickets` → process `ToTickets`

Source: `evals/scenarios/s6-to-tickets-skill/source.md` (an agent skill). One process, `ToTickets`, four
composites: `Intake`, `Survey`, `Breakdown`, `Publish`.

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 1 | "The issue tracker and triage label vocabulary should have been provided to you." | parameters `tracker`, `trackerCli`, `triageLabel` | start parameters |
| 2 | "If not, tell the user to run `/setup-matt-pocock-skills`." | `Intake/AskSource` (handler `ctx.show("notice", …)`) | notice on a person's step; publishing then falls back to local files |
| 3 | "Break a plan, spec, or conversation into a set of tickets" / "Work from whatever is already in the conversation context. If the user passes a reference (a spec path, an issue number or URL) as an argument …" | `Intake/AskSource` | a person's step (form: `plan` text, `reference`); asked again while both are empty (loop) |
| 4 | (engine) serves 3: fetch only when a reference was given | `Intake/HasReference` | decision from data (`request.reference`) |
| 5 | "fetch it and read its full body and comments." | `Intake/FetchReference` | agent work (`Read`, `Bash`: the spec in `repo`, the issue through `trackerCli`) → `reference.md` |
| 6 | (engine) one exit for both inner paths of 3–5 | `Intake/Gathered` | pass-through |
| 7 | "Explore the codebase (optional). If you have not already explored the codebase, do so" | `Survey/RouteExplore` | decision from data: `repo` given → explore, else skip |
| 8 | "to understand the current state of the code. Ticket titles … use the project's domain glossary vocabulary, and respect ADRs … Look for opportunities to prefactor" | `Survey/ExploreCode` | agent work (`Read`, `Bash` on `repo`) → `exploration.md` (glossary, ADRs, prefactor candidates) |
| 9 | (engine) one exit for skip / explored / explore failed | `Survey/Surveyed` | pass-through |
| 10 | "Draft vertical slices. Break the work into tracer bullet tickets." + `<vertical-slice-rules>` + "Give each ticket its blocking edges" + "Wide refactors are the exception … expand–contract … integrate-and-verify" | `Breakdown/DraftSlices` | agent work → `breakdown.md` (numbered list) + `tickets` (title, blockedBy, delivers, criteria, kind) + `featureSlug` |
| 11 | (engine) serves "each declaring the tickets that block it" and "in dependency order (blockers first)": the edges must name existing tickets and have no cycle, else no dependency order exists | `Breakdown/CheckEdges` | decision from data; sends the draft back (bounded: 3 drafts, then `failed`) |
| 12 | "Quiz the user. Present the proposed breakdown as a numbered list … Ask the user: granularity? blocking edges correct? merge or split?" | `Breakdown/Quiz` | a person's step (form `decision` approve/revise + `feedback`, `breakdown.md` displayed) |
| 13 | "Iterate until the user approves the breakdown." | `Quiz --revise--> DraftSlices` | loop (unbounded: a person drives it) |
| 14 | "How depends on the tracker … configured" | `Publish/RoutePublish` | decision from data (`tracker`) |
| 15 | "Local files → write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, numbered from 01 in dependency order (blockers first) … template" | `Publish/PublishLocal` | code (handler writes the output files under the same relative paths) |
| 16 | "A real issue tracker → publish one issue per ticket in dependency order … native blocking relationship … sub-issue … `ready-for-agent` label" + "Do NOT close or modify any parent issue." | `Publish/PublishTracker` | agent work (`Bash` on `trackerCli`) → `published` (ticket → issue id) |
| 17 | "Work the frontier: any ticket whose blockers are all done. For a purely linear chain that means top to bottom." | order inside 15 and 16 (topological order) | not a step |
| 18 | (engine) one exit for both publish ways | `Publish/Published` | pass-through |
| 19 | "In either form, avoid specific file paths or code snippets … Exception: a prototype snippet" | rule in the `DraftSlices` prompt | not a step |
| 20 | "Present … Title / Blocked by / What it delivers" | shape of `breakdown.md` (DraftSlices prompt) | not a step |

## Ends

| End (root event) | Where |
| --- | --- |
| `published` (local files) | `Publish/PublishLocal` → `Published` |
| `published` (tracker issues) | `Publish/PublishTracker` → `Published` |
| `cancelled` | `AskSource` declined; `Quiz` declined (the source names no cancel: every form can be declined) |
| `failed` | `FetchReference` fails (reference unreadable); `DraftSlices` fails; `CheckEdges` after 3 tangled drafts; `PublishTracker` fails (tracker unreachable) |
| `timedOut` | `DraftSlices` runs over its `timeout` (20m) (not tested: no test knob for a leaf timeout) |
| (not an end) | `ExploreCode` fails → `Surveyed`: exploring is optional, drafting goes on |

## Loops

1. `AskSource --empty--> AskSource`: neither a plan nor a reference given (asked until given).
2. `Quiz --revise--> DraftSlices`: the user asks for another breakdown, with feedback (unbounded).
3. `CheckEdges --tangled--> DraftSlices`: a blocker names no ticket, or the edges form a cycle (bounded: 3 drafts).

## Outside resources

| Resource | In the process | Fake |
| --- | --- | --- |
| The user's codebase | parameter `repo` (path), read by `FetchReference` (spec path) and `ExploreCode` | `fixtures/repo/` built by `fixtures/setup.sh` from `scripted/repo.json` (glossary `CONTEXT.md`, an ADR, a spec) + `git init` |
| The issue tracker (GitHub, Linear, …) | parameters `tracker` (`local` or a tracker name), `trackerCli` (its command), `triageLabel`; `PublishTracker` and `FetchReference` call it with `Bash` | `fixtures/tracker.sh` (create / show / list / edit / close; every edit or close is logged) over `fixtures/tracker/`, seeded by `setup.sh` from `scripted/tracker.json` (issue 12, a PRD) |
| `/setup-matt-pocock-skills` | notice text only | — |
| The conversation context | the `plan` field of the `AskSource` form | — |

## Goals

`ToTickets` outcome: "The approved tickets are published to the configured tracker in dependency order, each declaring its blockers; or the run stops cancelled or failed."

- "the work to break down is known" → `Intake` (`AskSource`, `FetchReference`)
- "tickets use the domain vocabulary and respect ADRs; prefactors found" → `Survey` (`ExploreCode`)
- "tickets are tracer-bullet slices (or expand–contract for a wide refactor), each declaring its blockers" → `Breakdown/DraftSlices`
- "the blocking edges admit a dependency order" → `Breakdown/CheckEdges`
- "the user approved the breakdown" → `Breakdown/Quiz`
- "published to the configured tracker, blockers first" → `Publish` (`RoutePublish`, `PublishLocal`, `PublishTracker`)

`Intake` outcome "request (and reference.md when a reference was given) hold the work": `AskSource` (request), `FetchReference` (reference.md), `HasReference`/`Gathered` (routing).
`Survey` outcome "exploration.md holds the glossary, ADRs and prefactor candidates, or exploring was skipped": `RouteExplore`, `ExploreCode`, `Surveyed`.
`Breakdown` outcome "an approved breakdown with acyclic blocking edges": `DraftSlices` (draft), `CheckEdges` (edges), `Quiz` (approval).
`Publish` outcome "one ticket per file or per issue, blockers first": `RoutePublish`, `PublishLocal`, `PublishTracker`, `Published`.
