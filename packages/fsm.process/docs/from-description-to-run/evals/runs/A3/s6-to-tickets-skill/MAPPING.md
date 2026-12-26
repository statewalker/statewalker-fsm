# MAPPING: To Tickets

Source: `evals/scenarios/s6-to-tickets-skill/source.md` (an agent skill). Processes: `ToTickets` (root), `TicketFile` (one local ticket file, spawned per ticket).

## Stages

| source | state | kind |
| --- | --- | --- |
| "The issue tracker and triage label vocabulary should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`" | `ToTickets/Setup` | decision on the parameters `tracker` and `readyLabel` (`configured`, `unconfigured`); the notice is `setup.md`, a `write` |
| "If the user passes a reference (a spec path, an issue number or URL) as an argument" | `ToTickets/CheckReference` | decision on the parameter `reference` (`given`, `none`) (engine: a router) |
| "fetch it and read its full body and comments" | `ToTickets/Fetch` | agent work, the table checking the sections Body and Comments of `source.md` (`fetched`, `unreadable`) |
| "If you have not already explored the codebase" | `ToTickets/CheckExplored` | decision on the parameter `explored` (`known`, `unknown`) (engine: a router) |
| "do so to understand the current state of the code"; "Look for opportunities to prefactor the code" | `ToTickets/Explore` | agent work: `codebase.md` with Current state, Vocabulary, Decisions, Prefactoring (`explored`, `noCodebase`) |
| "Break the work into **tracer bullet** tickets"; "Give each ticket its **blocking edges**" | `ToTickets/Draft` | agent work: `tickets` and `feature`, the table checking numbering, edges and order (`drafted`) |
| "Present the proposed breakdown as a numbered list … Ask the user" | `ToTickets/Quiz` | a person's form showing the list and asking the three questions (`approved`, `changesAsked`, `cancelled`) |
| "**How** depends on the tracker" | `ToTickets/ChooseTracker` | decision on `tracker` (`local`, `remote`) |
| "**Local files** → write one file per ticket" | `ToTickets/WriteTicketFiles`, `TicketFile/WriteFile` | per-item work: one child per ticket, each a `write` (`published`, `childFailed`; the child: `written`) |
| "**A real issue tracker (GitHub, Linear, …)** → publish one issue per ticket" | `ToTickets/PublishIssues` | agent work on the outside tracker, its record checked (`published`, `incomplete`) |

The root has ten states, all flat: a composite of the reading states would share no cell of its own (`source.md` and `codebase.md` go up to `Draft`), one of `Draft` and `Quiz` would share only `feedback` while five cells cross it, one of the publishing states shares nothing inside (D5).

## Sentences moved, narrowed or left out

| sentence | where, and why |
| --- | --- |
| "Work from whatever is already in the conversation context" | the start parameter `request` (what the user said, with what the conversation established) |
| "Ticket titles and descriptions should use the project's domain glossary vocabulary, and respect ADRs" | `codebase.md` sections Vocabulary and Decisions (`Explore`), read by `Draft`, whose prompt asks it |
| "Make the change easy, then make the easy change" | the Prefactoring section of `codebase.md`; kind `prefactor` in `Draft` |
| "Work the **frontier**: any ticket whose blockers are all done" | out of scope: it orders the work on the tickets after they are published; the blocking edges carry it |
| "Do NOT close or modify any parent issue" | `PublishIssues` prompt; the fake tracker logs every operation, so the real path can check none closes or edits the parent |
| "avoid specific file paths or code snippets … Exception: if a prototype produced a snippet" | `Draft` prompt; the exception is the ticket's `snippet`, printed by both templates |
| "Each slice is sized to fit in a single fresh context window" | `Draft` prompt; no table can measure it, the user's granularity answer judges it |
| "A completed slice is demoable or verifiable on its own" | acceptance `criteria`, at least one per ticket (`Draft` rule) and the prompt |
| "argument" parsing, `disable-model-invocation`, the frontmatter | out of scope: the source's own runtime |
| "GitHub, Linear, …" | not narrowed: `tracker` names any tracker and `trackerDoc` says its operations; only GitHub is faked (RESULT.md) |

## Required contents

| item | carried by |
| --- | --- |
| list: "**Title**", "**Blocked by**", "**What it delivers**" | the message of `Quiz`, from `tickets` |
| questions: granularity; "blocking edges correct"; "merged or split further" | the fields `granularity`, `edges`, `mergeOrSplit` of `Quiz` (plus `other`, any other change) |
| local template: number and title, What to build, Blocked by, Status, criteria | the `write` of `TicketFile/WriteFile`, from the child's parameters |
| "numbered from `01` in dependency order", `.scratch/<feature-slug>/issues/<NN>-<slug>.md` | `Draft` rule (each blocker has a smaller number), the path in `WriteFile` |
| issue template: Parent, What to build, Acceptance criteria, Blocked by | `PublishIssues` prompt (`tickets`, `parent`) |
| "Apply the `ready-for-agent` triage label unless instructed otherwise" | parameters `readyLabel`, `labelTickets` (default true), checked in `PublishIssues` |

## Done when, otherwise, loops

| row | rule or route |
| --- | --- |
| "Each slice cuts a narrow but COMPLETE path through every layer … NOT a horizontal slice of one layer" | `Draft` rule: a ticket of kind `slice` names at least two `layers` |
| "Any prefactoring should be done first" | `Draft` rule: every `prefactor` has a smaller number than every `slice` |
| "each batch its own ticket blocked by the expand" | `Draft` rule: a `migrate` is blocked by an `expand` of the same `refactor` |
| "delete the old form … in a ticket blocked by every migrate batch" | `Draft` rule: a `contract` is blocked by every `migrate` of its `refactor` |
| "share an integration branch that all block a final integrate-and-verify ticket" | `Draft` rule: an `integrate` is blocked by every `migrate` of its `refactor` |
| the breakdown fails its check | `revise` back to `Draft`, `checkFailed` after three calls (also `Fetch`, `Explore`; `PublishIssues` after two, the second only correcting the record) |
| "Iterate until the user approves the breakdown" | `changesAsked` back to `Draft`, unbounded (a loop through a person); an answer asking for changes and naming none is asked again (`reask`) |
| the user stops the quiz | `cancelled` end, nothing published (owner) |
| the reference cannot be read | `unreadable` end (owner) |
| no codebase at `repo` | `noCodebase` on to `Draft`: exploring is optional |
| "Use the platform's native blocking relationship where it has one; otherwise set each ticket's \"Blocked by\"" | `PublishIssues` learns it from `trackerDoc` before its first write and returns `blocking` (`native`, `text`); stand-in rows for both |
| "If the source was an existing issue, make each ticket its sub-issue" | `parent`, set by `Fetch` (empty when the source is no issue), checked on every record of `PublishIssues` |
| only some issues could be created | `incomplete` end, with `issues` and `missing` (owner) |

## Two sentences, one case

| sentences | order |
| --- | --- |
| "Break the work into tracer bullet tickets" and "Wide refactors are the exception to vertical slicing" | the exception wins for a wide refactor: the two-layer rule binds only kind `slice`; prompt, stand-in row, case `wide refactor` in `cases.json` |
| "make each ticket its sub-issue" and "Do NOT close or modify any parent issue" | the sub-issue link is made (more specific); the parent's text, labels and state stay untouched; `PublishIssues` prompt |
| "Each ticket's Blocked by lists …" and "Omit this section when blockers were set as native edges" | native: no section; text: the section; stand-in rows for both |

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the codebase | `repo` | `fixtures/repos/notes` |
| the tracker | `tracker`, `trackerRepo` | `fixtures/bin/gh` |
| the tracker's operations doc | `trackerDoc` | `fixtures/repos/notes/docs/agents/issue-tracker.md` |
| the reference | `reference` | issue #12 in the fake tracker |

## Cast

| role | states | sends |
| --- | --- | --- |
| user (starts the run: `ToTickets`) | `Quiz` | `approved`, `changesAsked`, `cancelled` |
| assistant | `Fetch`, `Explore`, `Draft`, `PublishIssues` | `unreadable`, `noCodebase`, `incomplete` |
| implementer (out of run: takes the tickets after `published`) | | |
| (check) | `Fetch`, `Explore`, `Draft`, `PublishIssues` | `fetched`, `explored`, `drafted`, `published` (`PublishIssues`), `revise`, `checkFailed` |
| (decision) | `Setup`, `CheckReference`, `CheckExplored`, `ChooseTracker` | `configured`, `unconfigured`, `given`, `none`, `known`, `unknown`, `local`, `remote` |
| (handler) | `WriteFile` | `written` |
| (join) | `WriteTicketFiles` | `published` (`WriteTicketFiles`) |

`assistant` is the source's one agent; `implementer` is named by its act (assumed).

## Goals

- `ToTickets`, "the approved tickets are published on the configured tracker" (`published`): `Quiz` (the approval), `ChooseTracker` (which tracker), `WriteTicketFiles` (files) and `PublishIssues` (issues).
- "each ticket names the tickets that block it" (`published`): `Draft` (the edges), `WriteTicketFiles` and `PublishIssues` (written out).
- "when the run stops earlier, what stopped it is recorded": `unconfigured`: `Setup` (`setup.md`); `unreadable`: `Fetch` (`problem`); `cancelled`: `Quiz` (nothing published); `incomplete`: `PublishIssues` (`issues`, `missing`, `problem`).
- Engine ends: `checkFailed` (an agent's output never passed its check), `failed` (an agent could not work), `childFailed` (a ticket file was not written).
- What the tickets are drafted from: `CheckReference` and `Fetch` (the reference), `CheckExplored` and `Explore` (the codebase).
- "make each ticket its sub-issue", "Apply the triage label": `PublishIssues`, the assistant.
- `TicketFile`, "the ticket's file is in the shared data": `WriteFile` (`written`).
