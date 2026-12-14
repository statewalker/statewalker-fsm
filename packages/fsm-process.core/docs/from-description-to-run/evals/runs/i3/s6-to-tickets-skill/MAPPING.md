# MAPPING — to-tickets → `ToTickets`

One process, `ToTickets` (no children: publishing is sequential, "blockers first", so it is one agent's
or one handler's work, not a fan-out).

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 1 | "The issue tracker and triage label vocabulary should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `CheckSetup` | decision (data: parameter `tracker`); `notConfigured` end carries the message |
| 2 | "Work from whatever is already in the conversation context." | `ContextRoute` (engine) | decision (data: `plan` / `reference` given?) |
| 2a | (same sentence: no conversation context and no reference) | `AskPlan` | person's step, asked until given |
| 3 | "If the user passes a reference (a spec path, an issue number or URL) as an argument, fetch it and read its full body and comments." | `Gather` | agent work (Read, Bash: `gh issue view`), writes `context.md` |
| 4 | "Explore the codebase (optional) … If you have not already explored the codebase, do so" | `ExploreRoute` (engine) | decision (data: parameter `repo` given?) |
| 5 | "understand the current state of the code … domain glossary vocabulary, and respect ADRs … Look for opportunities to prefactor" | `Explore` | agent work on parameter `repo`, writes `notes.md` |
| 5a | (engine: the composite `Understand` leaves through one event) | `Understood` (engine) | pass-through |
| 6 | "Break the work into tracer bullet tickets … Give each ticket its blocking edges … Wide refactors … expand–contract" | `Draft` | agent work, writes `breakdown.md`, returns `tickets` |
| 7 | "Give each ticket its blocking edges: the other tickets that must complete before it can start" / "numbered from 01 in dependency order (blockers first)" | `CheckEdges` (engine) | decision (code over `tickets`): every blocker exists and comes earlier (no cycle); sends back to `Draft`, bounded to 3 attempts |
| 8 | "Present the proposed breakdown as a numbered list … Ask the user … Iterate until the user approves the breakdown." | `Quiz` | person's step: `questions` with `decision` (approve / revise) + `feedback` |
| 9 | "How depends on the tracker … configured" | `PublishRoute` (engine) | decision (data: `tracker`) |
| 10 | "Local files → write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, numbered from `01` in dependency order … Use the per-ticket file template" | `WriteFiles` | code (handler renders the template into the instance's files) |
| 11 | "A real issue tracker (GitHub, Linear, …) → publish one issue per ticket in dependency order … native blocking relationship … sub-issue … Apply the `ready-for-agent` triage label … Do NOT close or modify any parent issue." | `FileIssues` | agent work (Bash: `gh`) on parameter `trackerProject`, writes `published.md`, returns `issueIds` |
| 11a | (engine: both publish paths leave `Publish` through one event) | `Published` (engine) | pass-through |
| — | "Work the frontier: any ticket whose blockers are all done." | — | guidance for whoever implements the tickets after publication; out of this process's scope (recorded in RESULT.md) |
| — | "avoid specific file paths or code snippets … Exception: if a prototype produced a snippet …" | `Draft` prompt | a writing rule for the agent, no state |

Composites: `Understand` (2–5a), `Breakdown` (6–8), `Publish` (9–11a).

## Ends

| End (root event) | How |
| --- | --- |
| `published` | tickets written as local files (`WriteFiles`) or filed on a tracker (`FileIssues`) |
| `notConfigured` | no tracker configured: the user is told to run `/setup-matt-pocock-skills` (`setupMessage`) |
| `cancelled` | the user declines the plan form (`AskPlan`) or the quiz (`Quiz`) |
| `edgesBroken` | the breakdown's blocking edges are still invalid after 3 drafts |
| `failed` | the reference cannot be read (`Gather`), the draft fails (`Draft`) or the tracker refuses (`FileIssues`) |

`Explore` failing does not end the run: the step is optional, so `failed` there goes on to `Understood`.

## Loops

1. `AskPlan --unusable--> AskPlan`: the plan given is too short to slice (fewer than 20 characters); asked until given or declined.
2. `CheckEdges --invalid--> Draft`: a blocker that does not exist or does not come earlier (a cycle); bounded: the third invalid draft ends `edgesBroken`.
3. `Quiz --revise--> Draft`: the user asks for a different granularity / edges / merge-split; unbounded (a person drives it).

## Outside resources

| Resource | Parameter | How the run gets it |
| --- | --- | --- |
| The tracker configuration (from `/setup-matt-pocock-skills`) | `tracker` (`local`, `github`, `linear`, …), `label` (fallback `ready-for-agent`) | start parameters |
| The plan in the conversation | `plan` (text) | start parameter, else the `AskPlan` form |
| A reference (spec path, issue number or URL) | `reference` | start parameter, read by the `Gather` agent (Read, Bash `gh issue view --comments`) |
| The codebase | `repo` (a local path) | start parameter, read by the `Explore` agent (Read, Bash) |
| The issue tracker project | `trackerProject` (`owner/repo` or team) | start parameter, used by the `FileIssues` agent (Bash `gh issue create`, sub-issues, blocking links) |
| `.scratch/<feature-slug>/issues/` in the project | — | written as instance files with the same relative path; copying them into the project is left to the caller (recorded in RESULT.md) |

## Goals

`ToTickets` outcome: "The approved tickets are published to the configured tracker, each with its blocking edges, or the run says why not."

- "the work to slice is known" → `Understand` (`ContextRoute`, `AskPlan`, `Gather` produce `context.md`; `ExploreRoute`/`Explore` add `notes.md`)
- "tickets are approved, each with its blocking edges" → `Breakdown` (`Draft` writes them, `CheckEdges` checks the edges, `Quiz` gets the approval)
- "published to the configured tracker" → `Publish` (`PublishRoute`, `WriteFiles` or `FileIssues`, `Published`)
- "or the run says why not" → `CheckSetup` (`notConfigured` with `setupMessage`), and the `cancelled` / `failed` / `edgesBroken` exits.

`Understand` outcome: "context.md holds the work to slice, and notes.md the codebase's vocabulary when a repository was given."
- "context.md holds the work" → `Gather` (fed by `ContextRoute` / `AskPlan`)
- "notes.md the codebase's vocabulary" → `Explore` (chosen by `ExploreRoute`)
- one exit → `Understood`

`Breakdown` outcome: "The user approved a numbered list of tickets whose blockers all come earlier."
- "numbered list of tickets" → `Draft`
- "whose blockers all come earlier" → `CheckEdges`
- "the user approved" → `Quiz`

`Publish` outcome: "Every approved ticket exists on the configured tracker, in dependency order."
- which tracker → `PublishRoute`
- local files → `WriteFiles`; a real tracker → `FileIssues`
- one exit → `Published`
