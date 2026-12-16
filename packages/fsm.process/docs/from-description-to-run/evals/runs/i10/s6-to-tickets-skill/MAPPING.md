# MAPPING: to-tickets → process `ToTickets`

One root process, no composites (the stages are one line with two loops and one branch).

## Rows

| # | Source (quoted) | State | Kind |
|---|---|---|---|
| 0 | "The issue tracker and triage label vocabulary should have been provided to you." | start parameters `tracker` (`local` \| `github`), `readyLabel` (default `ready-for-agent`); `Configured` | decision from data (`given`, `missing`) |
| 0b | "If not, tell the user to run `/setup-matt-pocock-skills`." | `AskTracker` (form `tracker`; message carries the notice); decline → end `unconfigured` | person's step (patterns.md, "A notice…": a later step needs the value) |
| 1a | "Work from whatever is already in the conversation context." | start parameter `request` (the words the skill is started with: the plan / spec / conversation text); `Gather` | agent work |
| 1b | "If the user passes a reference (a spec path, an issue number or URL) as an argument, fetch it and read its full body and comments." | start parameter `reference` (optional); `Gather` writes `context.md`, returns `parentIssue` (the issue number when the reference is an issue, else `none`) | agent work (Read, Bash on `repo` / tracker CLI); unreadable reference → `failed` |
| 2a | "If you have not already explored the codebase, do so to understand the current state of the code." | `Draft` (checklist item 1; reads `repo`) | agent work (merged into Draft: the exploration only serves the draft, and the source marks it optional) |
| 2b | "Ticket titles and descriptions should use the project's domain glossary vocabulary, and respect ADRs in the area you're touching." | `Draft` checklist item 2 (repo `CONTEXT.md`, `docs/adr/`) | agent work (soft rule: prompt only) |
| 2c | "Look for opportunities to prefactor … 'Make the change easy, then make the easy change.'" / "Any prefactoring should be done first" | `Draft` checklist item 3; ticket `kind: "prefactor"`; check (engine): a prefactor ticket is blocked only by prefactor tickets | agent work + trigger check |
| 3a | "Break the work into tracer bullet tickets." + vertical-slice-rules (every layer, demoable, one context window) | `Draft` checklist item 4, `tickets` variable, `breakdown.md` | agent work (soft rules: prompt only) |
| 3b | "Give each ticket its blocking edges … A ticket with no blockers can start immediately." | `tickets[].blockedBy` | agent work; check (engine): every blocker is an existing, lower-numbered ticket |
| 3c | "Wide refactors are the exception … expand–contract … migrate … each batch its own ticket blocked by the expand … contract … blocked by every migrate batch … integrate-and-verify" | `Draft` checklist item 5; ticket `kind`: `expand`/`migrate`/`contract`/`integrate`; check (engine): each migrate is blocked by an expand, the contract (or integrate) by every migrate | agent work + trigger check |
| 4a | "Present the proposed breakdown as a numbered list. For each ticket, show: Title / Blocked by / What it delivers" | `breakdown.md` (written by `Draft`), shown by `Quiz`'s form | agent output, form display |
| 4b | "Ask the user: granularity? blocking edges? merged or split?" | `Quiz` (form `breakdown`: `decision` approve \| revise, `feedback`) | person's step |
| 4c | "Iterate until the user approves the breakdown." | loop `Quiz:revise → Draft` (feedback kept in `feedback`, an input of Draft) | loop driven by a person (unbounded) |
| 4d | (engine) a revise with no feedback cannot drive a revision | `Quiz:unclear → Quiz` | asked until given (loop) |
| 4e | (engine) a declined Quiz form | end `cancelled` (the source names no non-success end) | decline |
| 5a | "Publish the approved tickets. How depends on the tracker" | `Route` (`local`, `github`) | decision from data |
| 5b | "Local files → one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, numbered from 01 in dependency order … per-ticket file template … never a single combined file" | `WriteFiles` (handler writes computed paths from `tickets`; `written` lists them) | code |
| 5c | "A real issue tracker → one issue per ticket in dependency order … native blocking relationship … sub-issue of the source issue … `ready-for-agent` label unless instructed otherwise" | `Publish` (agent, Bash on the tracker CLI given by `trackerDir`); returns `published` | agent work (outside effect) |
| 5d | "Do NOT close or modify any parent issue." | `Publish` prompt; real path checks the fake tracker log has no `close`/`edit` | rule |
| 5e | "Work the frontier: any ticket whose blockers are all done. For a purely linear chain that means top to bottom." | the order of `Publish` / `WriteFiles` (by number, blockers first); guaranteed by the Draft check (no forward edge, so no cycle) | order, not a step |
| 5f | "In either form, avoid specific file paths or code snippets … exception: prototype snippet" | `Draft` prompt | soft rule (prompt only) |
| 5g | (engine) "Publish … one issue per ticket": the published list must hold one issue per ticket, blockers mapped | `Publish` trigger; fails at once (`checkFailed`) since posting is an outside effect | check |
| — | "`disable-model-invocation: true`" | — | out of scope (the source's runtime: who may start the skill) |

## Done-when checks

| Item | Done when | Trigger |
|---|---|---|
| tracker config | `tracker` is `local` or `github` | `Configured`, `AskTracker` |
| context | `context.md` exists; `parentIssue` is a number or `none` | `Gather` |
| breakdown (every draft, first and revised) | tickets numbered 1..n, each with title, delivers, ≥1 criterion; every blocker an existing lower number; prefactor first; expand/migrate/contract edges; `breakdown.md` exists | `Draft` (send back with the reason, bounded: 3 tries → `checkFailed`) |
| approval | Quiz answered `approve` | `Quiz` |
| local tickets | one file per ticket under `.scratch/<slug>/issues/NN-<slug>.md` | `WriteFiles` (`written` has one path per ticket) |
| tracker tickets | one issue per ticket, each ticket's blockers given as the earlier issues | `Publish` (fails at once → `checkFailed`) |

## Ends

| End | Route(s) into it | What the source requires |
|---|---|---|
| `published` | `WriteFiles:published`, `Publish:published` | every approved ticket published, blockers first; on a tracker: label, parent link when the source was an issue, no parent change |
| `cancelled` | `Quiz` declined | (engine) nothing published |
| `unconfigured` | `AskTracker` declined | the user was told to run `/setup-matt-pocock-skills` (in the form's message) |
| `checkFailed` | `Draft` third failed check; `Publish` check | nothing published (Draft) / the post is reported incomplete (Publish) |
| `failed` / `timedOut` (engine) | `Gather`, `Draft`, `Publish` agent failure or timeout | — |

## Loops

- `Quiz:revise → Draft → Quiz` (person; unbounded; path with the same feedback twice).
- `Quiz:unclear → Quiz` (asked until given).
- `Draft:sendBack → Draft` (no person; bounded, 3 tries; `tries` reset by `Gather` and by `Quiz:revise`).

## People

- The user (`requester` role): `AskTracker`, `Quiz`.

## Outside resources

- `repo`: the codebase (fake: `fixtures/repo`, a git repository built by `setup.sh`, with `CONTEXT.md`, an ADR and a spec).
- the tracker (fake: `fixtures/tracker`, a CLI `tracker.sh` over `issues.json`, logging every operation to `log.jsonl`), given by `trackerDir`.
- `/setup-matt-pocock-skills`: another skill, only named in a notice (the user runs it), not called.

## Goals

Root outcome: "Every approved ticket is published to the configured tracker, blockers first; or the run ends unconfigured, cancelled or with a failed check."

- tracker known → `Configured`, `AskTracker`
- context gathered → `Gather`
- tickets drafted with valid blocking edges → `Draft`
- breakdown approved by the user → `Quiz`
- published to the configured tracker → `Route`, `WriteFiles`, `Publish`
