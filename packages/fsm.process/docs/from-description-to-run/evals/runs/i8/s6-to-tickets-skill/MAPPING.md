# MAPPING: to-tickets skill → process `ToTickets`

Source: `evals/scenarios/s6-to-tickets-skill/source.md` (an agent skill). One process, `ToTickets`, flat root (no composite).

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 0a | "The issue tracker and triage label vocabulary should have been provided to you." | parameters `tracker` (`local` \| `github`), `readyLabel` (default `ready-for-agent`); `CheckTracker` | decision (data): `given` / `missing` |
| 0b | "If not, tell the user to run `/setup-matt-pocock-skills`." | `AskTracker` (the notice is the form's message; a later step needs the value, patterns.md "A notice") | person's step (choice: `local`, `github`); decline → end `notConfigured` |
| 1a | "Work from whatever is already in the conversation context." | parameter `plan` (the conversation/plan text) | start parameter |
| 1b | "If the user passes a reference (a spec path, an issue number or URL) as an argument" | parameter `reference`; `CheckInput` | decision (data): `given` (plan or reference) / `missing` |
| 1c | (engine) nothing to break down when neither `plan` nor `reference` is given (serves 1a) | `AskPlan` | person's step (questions: plan, reference); decline → `cancelled` |
| 1d | "fetch it and read its full body and comments." | `Gather` → `context.md`, `parentIssue` | agent work (Read, Bash on `repo` / `trackerDir`) |
| 2a | "Explore the codebase (optional). If you have not already explored the codebase, do so to understand the current state of the code." | `Explore` → `exploration.md` | agent work (a run never explored before, so it always runs) |
| 2b | "Ticket titles and descriptions should use the project's domain glossary vocabulary, and respect ADRs in the area you're touching." | `Explore` checklist (`## Glossary`, `## ADRs`) → read by `Draft` | agent work (checklist item) |
| 2c | "Look for opportunities to prefactor the code … 'Make the change easy, then make the easy change.'" | `Explore` checklist (`## Prefactoring`) | agent work (checklist item) |
| 3a | "Break the work into tracer bullet tickets." + vertical-slice-rules (complete path through every layer; demoable/verifiable; fits one fresh context window; prefactoring first) | `Draft` → `breakdown.md`, `tickets`, `featureSlug` | agent work (checklist) |
| 3b | "Give each ticket its blocking edges … A ticket with no blockers can start immediately." | `tickets[].blockedBy` | agent work (checklist item) |
| 3c | "Wide refactors are the exception … expand–contract … migrate batches … each batch its own ticket blocked by the expand … contract … blocked by every migrate batch … integrate-and-verify ticket" | `Draft` checklist; `tickets[].kind` ∈ `prefactor, slice, expand, migrate, contract, integrate` | agent work (checklist item) |
| 3d | (engine) check implied by 3b/3c and step 5's "numbered … in dependency order (blockers first)": every blocker exists and has a lower number (so no cycle), prefactors come before slices, every migrate is blocked by an expand, a contract / integrate is blocked by every migrate | `Draft` trigger | code (check), sends back `invalid` (bounded: 3 tries → `failed`) |
| 4a | "Present the proposed breakdown as a numbered list. For each ticket, show: Title, Blocked by, What it delivers" | `breakdown.md` written by `Draft`, displayed by `Quiz` | agent work (file format) |
| 4b | "Ask the user: granularity … blocking edges … merged or split" | `Quiz` | person's step (questions: `decision` approve/revise + `feedback`) |
| 4c | "Iterate until the user approves the breakdown." | `Quiz` `revise` → `Draft` | loop (person-driven, unbounded) |
| 5a | "Publish the approved tickets. How depends on the tracker" | `RouteTracker` | decision (data): `local` / `remote` |
| 5b | "Local files → write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, numbered from 01 in dependency order … per-ticket file template … never a single combined file." | `WriteFiles` (handler from `tickets`, `featureSlug`, `readyLabel`) → files, `written` | code |
| 5c | "A real issue tracker → publish one issue per ticket in dependency order … native blocking relationship … otherwise 'Blocked by' … sub-issue … `ready-for-agent` label unless instructed otherwise" + issue-template | `PublishIssues` → `issues` | agent work (Bash on the tracker named by `trackerDir`) |
| 5d | "Work the frontier: any ticket whose blockers are all done. For a purely linear chain that means top to bottom." | order of 5b/5c (blockers first) | order of a step, not a step |
| 5e | "Do NOT close or modify any parent issue." | `PublishIssues` prompt rule; checked on the fake tracker in the real run | agent work (rule) |
| 5f | "avoid specific file paths or code snippets … Exception: if a prototype produced a snippet …" | `Draft` checklist | agent work (rule) |
| – | `disable-model-invocation: true` (front matter) | — | out of scope (the source's own runtime) |
| – | "Each slice is sized to fit in a single fresh context window" | `Draft` checklist (sizing rule for the tickets, kept: it is about the tickets, not about this run) | agent work (checklist item) |

## Ends

| End (root event) | Required of it | Routes into it |
| --- | --- | --- |
| `published` (`publishedTo: "local"`) | one file per approved ticket under `.scratch/<featureSlug>/issues/NN-<slug>.md`, numbered from 01 blockers first, each with **What to build**, **Blocked by**, **Status:** `readyLabel`, acceptance criteria | `WriteFiles` |
| `published` (`publishedTo: "tracker"`) | one issue per ticket in dependency order, native blocking links, label, sub-issue of the parent when the reference was an issue; parent never closed or modified; `issues` maps every ticket number to an issue id | `PublishIssues` |
| `notConfigured` | no tracker; the user was told to run `/setup-matt-pocock-skills` (AskTracker message) | `AskTracker` declined |
| `cancelled` | nothing published (`status` says who withdrew) | `AskPlan` declined (`status: "noPlan"`), `Quiz` declined (`status: "withdrawn"`) |
| `failed` / `timedOut` | nothing published past the failing step | `Gather`, `Explore`, `Draft` (3 invalid breakdowns), `PublishIssues` failed or timed out |

## Loops

- `Quiz` → `revise` → `Draft` → `Quiz` (person-driven, unbounded): paths `revise-split`, `revise-same`.
- `Quiz` → `unclear` → `Quiz` (revise with no feedback: asked until given): path `quiz-unclear`.
- `Draft` → `invalid` → `Draft` (no person, bounded at 3 tries by `draftTries`, reset by `Explore` and by `Quiz` revise): paths `draft-fixed-once`, `draft-limit`.

## People

- The user (`requester` role): `AskTracker`, `AskPlan`, `Quiz`.

## Outside resources

- The codebase: parameter `repo` (fake: `fixtures/repo`, git repo built by `setup.sh` with `CONTEXT.md` glossary, `docs/adr/`, `docs/specs/`).
- The issue tracker: parameter `trackerDir` (fake: `fixtures/tracker`, a small CLI `tracker.mjs` with native blocked-by links, labels, sub-issues; issues in `issues/<n>.json`).
- A referenced spec / issue: parameter `reference` (a path in `repo` or `#<n>` on the tracker).

## Goals (root outcome: "The approved tickets are published to the configured tracker, each with its blocking edges, or the run ends saying why not.")

- The tracker is known → `CheckTracker`, `AskTracker`.
- There is something to break down → `CheckInput`, `AskPlan`.
- The full context is read (reference body and comments) → `Gather`.
- Tickets use the glossary, respect ADRs, prefactor first → `Explore`.
- The tickets are tracer-bullet slices with valid blocking edges in dependency order → `Draft`.
- The user approved the breakdown → `Quiz`.
- Published the right way for the tracker → `RouteTracker`, `WriteFiles`, `PublishIssues`.
