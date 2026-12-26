# MAPPING: to-tickets → `ToTickets`, `TicketFile`

Source: `packages/fsm.process/docs/from-description-to-run/evals/scenarios/s6-to-tickets-skill/source.md`, an agent skill.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The issue tracker and triage label vocabulary should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `ToTickets/CheckSetup` | a decision on `tracker`, `readyLabel`, `trackerProject`; the notice is `setup-needed.md`, written on entry |
| "Work from whatever is already in the conversation context. If the user passes a reference … as an argument" | `ToTickets/CheckReference` | a decision on `reference`; the conversation is the parameter `request` |
| "fetch it and read its full body and comments" | `ToTickets/Fetch` | agent work; `source.md` with both parts; `sourceIssue` |
| "If you have not already explored the codebase, do so"; "(optional)" | `ToTickets/CheckExplored` | a decision on `alreadyExplored` and `codebase` |
| "understand the current state of the code"; "domain glossary vocabulary, and respect ADRs"; "Look for opportunities to prefactor" | `ToTickets/Explore` | agent work; one checklist, four sections of `codebase.md` |
| "Break the work into tracer bullet tickets"; "Give each ticket its blocking edges"; "Wide refactors are the exception" | `ToTickets/Breakdown/Draft` | agent work; `tickets`, `feature` |
| "Present the proposed breakdown as a numbered list … Ask the user" | `ToTickets/Breakdown/Quiz` | a person's form: the list in its message, one field per question, a decision |
| "Iterate until the user approves the breakdown." | `ToTickets/Breakdown` | (engine) the composite holding the loop `Draft`, `Quiz`; they share `feedback` |
| "How depends on the tracker … configured" | `ToTickets/RouteTracker` | a decision on `tracker` |
| "Local files → write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md`" | `ToTickets/WriteFiles`, `TicketFile/WriteTicket` | per-item work: one child per ticket, a composed file each |
| "A real issue tracker (GitHub, Linear, …) → publish one issue per ticket in dependency order" | `ToTickets/PublishIssues` | agent work on an outside system |

## Sentences moved, or left out

| source | where, and why |
| --- | --- |
| "numbered from `01` in dependency order (blockers first)" | `Draft`'s table: numbers 1 to n, each blocker lower; `WriteFiles` formats them |
| "Any prefactoring should be done first"; "Make the change easy, then make the easy change" | `Explore` finds it, `Draft`'s table orders it: every `prefactor` ticket before all others |
| "Ticket titles and descriptions should use the project's domain glossary vocabulary, and respect ADRs" | `Explore` collects them in `codebase.md`, `Draft`'s prompt applies them |
| "Each slice is sized to fit in a single fresh context window" | `Draft`'s prompt; no table can measure it; judged by the user's answer on granularity |
| "avoid specific file paths or code snippets … Exception: if a prototype produced a snippet" | `Draft`'s prompt; the table refuses code blocks outside `snippet`, and a `snippet` not noted as a prototype's |
| "let them share an integration branch that all block a final integrate-and-verify ticket" | kind `integrate`, blocked by the refactor's migrate and contract tickets |
| "Use the platform's native blocking relationship where it has one; otherwise set each ticket's "Blocked by"" | parameter `nativeBlocking`; both ways in `PublishIssues`'s prompt and table |
| "If the source was an existing issue, make each ticket its sub-issue (tracker doc's operation)" | `sourceIssue` from `Fetch`; `parent` in `issues`, checked; the operation is in `trackerDoc` |
| "Do NOT close or modify any parent issue." | `PublishIssues`'s prompt; checked on the fake's log in the real run (the agent's word is no check) |
| "one ticket per file, never a single combined file" | one `TicketFile` child per ticket |
| "Work the frontier: any ticket whose blockers are all done. For a purely linear chain that means top to bottom." | out of scope: it is how the published tickets are then worked, after the end; the edges and the ready label it needs are published |
| "disable-model-invocation: true" and the front matter | out of scope: only the source's own runtime needs it |

## Required contents

| item | what carries it |
| --- | --- |
| quiz: Title, Blocked by, What it delivers | `Quiz`'s message, from `tickets` |
| quiz: granularity, blocking edges, merge or split | `Quiz`'s fields `granularity`, `edges`, `mergeOrSplit` |
| local template: `<NN>: <Ticket title>`, What to build, Blocked by, Status, criteria | `TicketFile`'s parameters `heading`, `delivers`, `blockers`, `status`, `criteria` |
| issue template: Parent, What to build, Acceptance criteria, Blocked by (omitted with native edges) | `PublishIssues`'s prompt, from `sourceIssue`, `tickets`, `nativeBlocking` |

## Done when, otherwise

| row | rule or route |
| --- | --- |
| a slice cuts through every layer; is "demoable or verifiable on its own" | `drafted`: at least two `layers`, a `demo` |
| expand first; each batch "blocked by the expand"; contract "blocked by every migrate batch" | `drafted`: the clauses on `kind` and `refactor` |
| "Iterate until the user approves" | `approved` only on the decision `approve` |
| every ticket published with its edges | `published`: files by the join, issues by the record's check |
| if not provided (tracker, labels) | `unconfigured` |
| the reference cannot be read (source silent; owner's answer) | `sourceNotFound`, with `source-not-found.md` |
| no codebase at the path (source: optional) | `noCodebase`, on to `Breakdown` |
| the user declines the quiz (source silent) | `cancelled` |
| the tracker refuses part of it (source silent) | `partlyPublished` |

## Two sentences, one case

| sentences | order chosen |
| --- | --- |
| "Each slice cuts … through every layer" and "Wide refactors are the exception to vertical slicing" | the exception, as the source says: only `kind` `slice` needs layers; `Draft`'s prompt, a stand-in row, cases "wide refactor" |
| "avoid … code snippets" and "Exception: if a prototype produced a snippet" | the exception, as the source says: cases "prototype snippet" |
| "Apply the `ready-for-agent` triage label" and "unless instructed otherwise" | the user's instruction: `applyReadyLabel`; a stand-in row, case "no label asked" |

## Ends

| end | what the source requires there |
| --- | --- |
| `published` | every approved ticket at the tracker, with its edges; one end for files and issues: the caller's next act is the same |
| `unconfigured` | the user told to run the setup |
| `sourceNotFound` | (engine) the user told which reference |
| `cancelled` | (engine) nothing published |
| `partlyPublished` | (engine) `issues` and `problem` name what the tracker holds |
| `checkFailed`, `failed`, `childFailed` | (engine) agent work that never passed its check, or could not be done; a child that crashed |

## Loops

| loop | bound |
| --- | --- |
| `Quiz` `changesAsked` → `Draft` | none: "until the user approves" |
| `Quiz` `reask` | none (a change that names nothing); the user may decline |
| `Fetch`, `Explore`, `PublishIssues` `revise` | 2 calls, then `checkFailed`; `PublishIssues`'s second call corrects the record only |
| `Draft` `revise` | 3 calls, then `checkFailed` |

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the project's repository | `codebase` | `fixtures/repo` |
| the issue tracker | `tracker`, `trackerProject`, `nativeBlocking` | `fixtures/bin/gh` |
| the tracker document of the setup skill | `trackerDoc` | `fixtures/repo/docs/agents/issue-tracker.md` |

## Cast

| role | states | sends |
| --- | --- | --- |
| user (starts the run: `ToTickets`) | `Quiz` | `approved`, `changesAsked`, `cancelled` |
| assistant | `Fetch`, `Explore`, `Draft`, `PublishIssues` | `sourceNotFound`, `noCodebase`, `partlyPublished` |
| (check) | `Fetch`, `Explore`, `Draft`, `PublishIssues`, `Quiz` | `fetched`, `explored`, `drafted`, `published` (`PublishIssues`), `revise`, `reask`, `checkFailed` |
| (decision) | `CheckSetup`, `CheckReference`, `CheckExplored`, `RouteTracker` | `configured`, `unconfigured`, `referenced`, `inConversation`, `unexplored`, `skipped`, `local`, `issueTracker` |
| (join) | `WriteFiles` | `published` (`WriteFiles`) |
| (handler) | `WriteTicket` | `written` |
| whoever works the tickets (out of run, after `published`) | | |

## Goals

- `ToTickets`, "every ticket is published to the configured tracker, blockers first, each naming the tickets that block it" (`published`): `Fetch` and `Explore` (what the work is), `Breakdown` (the approved tickets and edges), `WriteFiles` or `PublishIssues` (the publication).
- `ToTickets`, "setup-needed.md tells the user what to run" (`unconfigured`): `CheckSetup`.
- `ToTickets`, "source-not-found.md names it" (`sourceNotFound`): `Fetch`.
- `ToTickets`, "nothing is published" (`cancelled`): `Breakdown`; also at `checkFailed` and `failed` before publication.
- `ToTickets`, "the record of the issues names what the tracker holds" (`partlyPublished`, and `checkFailed` of `PublishIssues`): `PublishIssues`. `childFailed`: `WriteFiles`, an engine crash.
- `Breakdown`, "tickets is the approved breakdown and feature its short name": `Draft` makes them, `Quiz` has them approved.
- `TicketFile`, "holds the ticket" (`written`): `WriteTicket`.
- Action "fetch it and read": `Fetch`, assistant. "explore": `Explore`, assistant. "ask the user": `Quiz`, answered by the user. "publish": `WriteFiles` (local), `PublishIssues`, assistant. "make each ticket its sub-issue", "apply the label": `PublishIssues`, assistant.
