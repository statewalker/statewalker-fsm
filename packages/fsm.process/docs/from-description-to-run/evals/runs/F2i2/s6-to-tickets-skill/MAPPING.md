# MAPPING

Source: `evals/scenarios/s6-to-tickets-skill/source.md` (the `to-tickets` agent skill). Root process `ToTickets`, child `TicketFile`. "Owner" is the process owner's answer in `questions-1.json`.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The issue tracker and triage label vocabulary should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`" | `ToTickets/Configured` | a decision from data (the start parameter `setup`; owner 4: both are needed) |
| "Work from whatever is already in the conversation context. If the user passes a reference … fetch it and read its full body and comments" | `Gather` | agent work (parameters `request`, `reference`), checked, bounded |
| owner 3: "Stop, say that the reference could not be read and why, and ask the user for a working reference, the content itself, or explicit permission to go on" | `AskReference` | a person's step, re-asked until usable |
| "If you have not already explored the codebase" | `ToExplore` | a decision from data (parameters `explored`, `repo`); when nothing is explored it writes why into `codebase.md` |
| "do so to understand the current state of the code"; "Look for opportunities to prefactor the code" | `Explore` | agent work, checked, bounded |
| "Break the work into tracer bullet tickets"; "Give each ticket its blocking edges" | `Draft` | agent work, checked, bounded |
| "Present the proposed breakdown as a numbered list … Ask the user … Iterate until the user approves the breakdown" | `Quiz` | a person's review with text, re-asked until usable |
| "How depends on the tracker `/setup-matt-pocock-skills` configured" | `ByTracker` | a decision from data (`setup.kind`) |
| "Local files → write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md`" | `WriteFiles`, child `TicketFile` (`WriteTicket`) | per-item children, a join; each file is made of data only, so code writes it |
| "A real issue tracker → publish one issue per ticket in dependency order (blockers first)" | `PublishIssues`: `NextTicket`, `ComposeIssue`, `PublishTicket` | per item, one after another: a decision, code that composes the body, agent work on the tracker |
| owner 2: "Stop there. Tell the user which issues were created …, which ticket was refused and why, and which are still unpublished" | `StopReport` | code: `message` and `stopped.md` |
| (engine) the two branches meet; "Work the frontier: any ticket whose blockers are all done" | `Report` | code: `message` and `report.md` name the tickets that can start |

## Sentences carried inside a stage, or left out

| source | where, why |
| --- | --- |
| "Ticket titles and descriptions should use the project's domain glossary vocabulary, and respect ADRs in the area" | `Explore` records both (`## Glossary`, `## Decisions` of `codebase.md`), `prompts/Draft.md` applies them |
| "Make the change easy, then make the easy change"; "Any prefactoring should be done first" | `codebase.md`'s `## Prefactoring`; `Draft`'s rule: a `prefactor` ticket is numbered before every other ticket |
| "a narrow but COMPLETE path through every layer … NOT a horizontal slice of one layer" | `Draft`: each ticket returns its `layers`; the rule refuses a slice with fewer than two |
| "A completed slice is demoable or verifiable on its own"; "sized to fit in a single fresh context window" | `prompts/Draft.md`; the rule checks only that a ticket has acceptance criteria (the size is a judgment, shown to the user in `Quiz`) |
| "A ticket with no blockers can start immediately" | `blockedBy` empty: "None (can start immediately)" in the file and the issue; `Report` lists them |
| "Wide refactors are the exception … expand–contract", "each batch its own ticket blocked by the expand", "contract … blocked by every migrate batch" | `Draft`'s rule on `kind` (`expand`, `migrate`, `contract`) and `refactor` |
| "let them share an integration branch that all block a final integrate-and-verify ticket" | `kind` `integrate`, blocked by every migrate batch of its refactor (the same rule); `prompts/Draft.md` has each batch name the branch |
| the three questions of the quiz | the fields `granularity`, `edges`, `mergeSplit` of `Quiz`'s form (`other` for the rest) |
| "Title", "Blocked by", "What it delivers" per ticket | `Quiz`'s message, one numbered entry per ticket |
| "numbered from `01` in dependency order"; "one ticket per file, never a single combined file" | `Draft`'s rule (a blocker has a lower number); one `TicketFile` child per ticket |
| "Use the platform's native blocking relationship where it has one; otherwise set each ticket's 'Blocked by'" | parameter `nativeBlocking`, known before the first write; `ComposeIssue` leaves the section out when the edges are native; `PublishTicket`'s rule compares the edges with the real identifiers |
| "If the source was an existing issue, make each ticket its sub-issue" | `sourceIssue` from `Gather`; `PublishTicket`'s rule on `issue.parent` |
| "Apply the `ready-for-agent` triage label unless instructed otherwise" | parameter `triageLabel`, default `ready-for-agent` |
| "Do NOT close or modify any parent issue" | `prompts/PublishTicket.md`; the real path checks the tracker's log |
| the local ticket template (title, What to build, Blocked by, Status, criteria) | `WriteTicket`'s `write` |
| the issue template (Parent, What to build, Acceptance criteria, Blocked by) | `ComposeIssue`'s `write` of `issue.md` |
| "avoid specific file paths or code snippets … Exception: if a prototype produced a snippet" | `prompts/Draft.md`; the ticket's `snippet` field, printed under "From a prototype:" |
| "Work the frontier … For a purely linear chain that means top to bottom" | the work on the tickets follows the run's end: `out of scope`, except the sentence in `Report`'s message |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| tracker or labels not provided | `Configured` `unconfigured` end, `message` naming the setup command |
| no reference passed | `Gather` works from `request` alone |
| the reference cannot be read | `Gather` `unreadable` to `AskReference`, `sourceGiven` back to `Gather` (loop, unbounded: the user may decline) |
| already explored, or no codebase named | `ToExplore` `skip` to `Draft` (the step is "(optional)") |
| an agent's output fails its check | `revise` back to the same state; `checkFailed` on the third (`PublishTicket`: on the second, the re-visit repairing the record only) |
| the user asks for changes, also beside an approval (owner 5) | `Quiz` `changes` back to `Draft`, with `feedback` (loop, unbounded: "Iterate until the user approves") |
| an answer that neither approves nor says what to change; a source answer without its text | `reask` of `Quiz`, `AskReference` (loops, unbounded: the user may decline) |
| the user declines the quiz (owner 1) or the reference question | `cancelled` end, nothing published |
| the tracker refuses a ticket, or the publisher fails (owner 2) | `refused`, `failed`, `checkFailed` of `PublishTicket` to `StopReport`, `stopped` end |
| an agent before the publishing cannot work | `failed` end; its check fails for the last time: `checkFailed` end |
| a ticket file cannot be written | `childFailed` end |
| more tickets to publish | `NextTicket` `next` to `ComposeIssue`, `composed` to `PublishTicket`, `issueCreated` back to `NextTicket` (loop bounded by the list), `issuesPublished` past its end |
| success | `published` end |

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the conversation | `request` | text in the paths |
| a spec path, issue or URL | `reference` | issue `#12` of the fake tracker |
| the codebase | `repo` | `fixtures/notes/` |
| the tracker and its labels | `setup` (`kind`, `tracker`, `labels`), `nativeBlocking` | `fixtures/bin/tracker` |
| the project's `.scratch/` folder | the run's shared data, same relative paths | – |

## Cast

| role | states | sends |
| --- | --- | --- |
| user (starts the run) | `Quiz`, `AskReference` | `approved`, `changes`, `cancelled`, `sourceGiven` |
| planner | `Gather`, `Explore`, `Draft` | `gathered`, `unreadable`, `explored`, `drafted` |
| publisher (assumed: the source names no separate role) | `PublishIssues`, `PublishTicket` | `issueCreated`, `refused` |
| implementer | out of run (`published` hands the tickets on) | – |
| (check) | `Gather`, `Explore`, `Draft`, `PublishTicket` | `revise`, `checkFailed` |
| (decision) | `Configured`, `ToExplore`, `ByTracker`, `NextTicket` | `configured`, `unconfigured`, `explore`, `skip`, `local`, `real`, `next`, `issuesPublished` |
| (handler) | `WriteTicket`, `ComposeIssue`, `StopReport`, `Report` | `ticketWritten`, `composed`, `stopped`, `published` |
| (join) | `WriteFiles` | `filesWritten` |
| (engine) | agents, children | `failed`, `childFailed` |

## Goals

- `ToTickets`' outcome "every approved ticket is published with its blocking edges" (`published`): `Quiz` (approved), then `WriteFiles` and `TicketFile` (one file per ticket) or `PublishIssues` (one issue per ticket); "message names the tickets that can start" (`published`): `Report`.
- `unconfigured`: `message` names the setup command: `Configured`. `cancelled`: `message` says nothing was published: `Quiz`, `AskReference`. `stopped`: `message` names the issues created, the ticket that failed and why, the tickets left: `StopReport`. `failed`, `checkFailed`: nothing was published, an agent before the publishing could not work or failed its check: `Gather`, `Explore`, `Draft`. `childFailed`: a ticket file was not written: `WriteFiles`.
- `PublishIssues`' outcome "one issue per ticket, each with its real identifier, label, parent and blocking edges": `NextTicket` (the order, the blockers' identifiers), `ComposeIssue` (the body), `PublishTicket` (the issue and its record); "when a ticket could not be published, message says…": `StopReport`.
- Actions the source assigns: fetch the reference (`Gather`, planner), explore (`Explore`, planner), draft (`Draft`, planner), approve (`Quiz`, user), publish (`PublishTicket`, publisher; `WriteTicket`, code).
