# MAPPING: To Tickets

Source: `scenarios/s6-to-tickets-skill/source.md`, an agent skill. Its one agent is one role; "ask the user" is a form.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The issue tracker and triage label vocabulary should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`" | `ToTickets/CheckSetup` | a decision on `tracker`, `readyLabel` (a real tracker: also `project`, `nativeBlocking`); not provided: `unconfigured`, the notice written in `setup-needed.md` |
| "1. Gather context … Work from whatever is already in the conversation context" | `ToTickets/Context/FindSource` | (engine) a decision: `referenced`, `inContext` (the `plan` parameter holds the conversation's plan), `planMissing` |
| "If the user passes a reference (a spec path, an issue number or URL) as an argument, fetch it and read its full body and comments" | `ToTickets/Context/Fetch` | agent work: `reference.md` with the body and the comments, `sourceIssue`; `fetched` or `unreadable` |
| (no sentence: the reference cannot be read, or there is no plan; the owner's answer `unreadable-reference`) | `ToTickets/Context/AskSource` | a person's step: another reference (`newReference`), the plan itself (`planGiven`), or the conversation's plan alone (`keepConversation`) |
| "2. Explore the codebase (optional) … If you have not already explored the codebase" | `ToTickets/Context/CheckExplored` | a decision on `alreadyExplored` and `codebase`: `contextReady` or `explorationNeeded` |
| "do so to understand the current state of the code"; "domain glossary vocabulary, and respect ADRs"; "Look for opportunities to prefactor the code" | `ToTickets/Context/Explore` | agent work: `codebase.md` with sections Current state, Glossary, Decisions, Prefactoring; `contextReady`, or `noCodebase` (exploring is optional: on without it) |
| "3. Draft vertical slices … Break the work into tracer bullet tickets … Give each ticket its blocking edges" | `ToTickets/Breakdown/Draft` | agent work: `tickets`, `feature`, `layers`; its table checks them; bounded (`rounds`) |
| "4. Quiz the user. Present the proposed breakdown as a numbered list … Iterate until the user approves the breakdown" | `ToTickets/Breakdown/Quiz` | a person's step showing the list and asking the three questions: `approved`, `changesRequested` back to `Draft` |
| "5. … How depends on the tracker `/setup-matt-pocock-skills` configured" | `ToTickets/ChooseTracker` | a decision on `tracker`: `toFiles`, `toIssues` |
| "Local files → write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md`" | `ToTickets/WriteTicketFiles`, one `TicketFile/WriteFile` per ticket | per-item work, a composed file each (data only, so no agent): `written` (`TicketFile`), joined as `published` |
| "A real issue tracker → publish one issue per ticket in dependency order (blockers first)" | `ToTickets/PublishIssues` | agent work on an outside system: `published` or `stopped`; a record failing its check goes back once, to re-read only |
| (no sentence: the tracker refuses a ticket midway; the owner's answer `partial-publish`) | `ToTickets/ReportIncomplete` | (engine) a composed file, `publish-report.md`: which tickets were created, with identifiers, which not, why; `publishIncomplete` |

The composites `Context` (gathers what is known) and `Breakdown` (iterates until approved) group steps 1–2 and 3–4.

## Sentences moved, carried or left out

| source | where, why |
| --- | --- |
| "tracer-bullet vertical slices, each declaring the tickets that block it" | `Draft`: `tickets[].kind`, `blockedBy` |
| "Each slice cuts a narrow but COMPLETE path through every layer (schema, API, UI, tests)" | `Draft`'s rule: each `slice` lists every layer of `layers`; prompt |
| "A completed slice is demoable or verifiable on its own" | `Draft`'s rule: each ticket has `acceptance` criteria; prompt |
| "Each slice is sized to fit in a single fresh context window" | `Draft`'s prompt; judged by the user (`Quiz`, granularity): no table can measure it |
| "Any prefactoring should be done first"; "Make the change easy, then make the easy change" | `Draft`'s rule: every `prefactor` ticket is numbered before every `slice`; prompt |
| "A ticket with no blockers can start immediately" | "None (can start immediately)" in the quiz, the file and the issue |
| "Wide refactors are the exception to vertical slicing … expand–contract" | `Draft`: kinds `expand`, `migrate`, `contract`; the rule: each batch blocked by its expand, the contract by every batch of that `refactor` |
| "batches sized by blast radius (per package, per directory) … keeping CI green" | `Draft`'s prompt |
| "When even the batches can't stay green alone … a final integrate-and-verify ticket; green is promised only there" | `Draft`: kind `integrate`, the rule: blocked by every batch of its `refactor`; prompt |
| "For each ticket, show: Title, Blocked by, What it delivers" | `Quiz`'s message, from `tickets` |
| "Does the granularity feel right?", "Are the blocking edges correct …?", "Should any tickets be merged or split further?" | `Quiz`'s fields `granularity`, `edges`, `mergeOrSplit` |
| "numbered from `01` in dependency order (blockers first)" | `Draft`'s rule: numbers 1, 2, … in list order, each blocker a smaller number; `TicketFile` writes `NN` |
| "one ticket per file, never a single combined file" | one `TicketFile` child per ticket |
| "each ticket's blocking edges can reference real identifiers" | `PublishIssues`'s rule: `issues[].blockedBy` are the identifiers of the blocking tickets' issues |
| "Use the platform's native blocking relationship where it has one; otherwise set each ticket's "Blocked by" to the blocking issues" | `nativeBlocking` (part of the tracker setup, known before the first write); `issues[].edges` is `native` or `text`, checked |
| "If the source was an existing issue, make each ticket its sub-issue (tracker doc's operation)" | `sourceIssue` from `Fetch`; `issues[].parent`, checked; `trackerDoc` names the document |
| "Apply the `ready-for-agent` triage label unless instructed otherwise" | `readyLabel`, the vocabulary's word or the caller's instruction; `issues[].label`, checked; the file's Status |
| "Do NOT close or modify any parent issue" | `PublishIssues`'s prompt; the fake's log is checked in the real path |
| the local ticket template: title, What to build, Blocked by, Status, criteria | `TicketFile/WriteFile`'s `write` |
| the issue template: Parent (only from an existing issue), What to build, Acceptance criteria, Blocked by (omitted when native) | `PublishIssues`'s prompt; the fake's state is checked in the real path |
| "avoid specific file paths or code snippets … Exception: if a prototype produced a snippet" | `Draft`'s prompt ("avoid" is soft: no rule) |
| "Work the frontier: any ticket whose blockers are all done" | out of scope: the order in which the tickets are worked after the end; the edges carry it |
| "disable-model-invocation: true", the skill's front matter | out of scope: the source's own runtime |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| the tracker or the labels were not provided | `unconfigured` |
| the reference cannot be read, or no plan | `unreadable`, `planMissing` to `AskSource`, repeated until usable (loop through a person) |
| the user declines `AskSource` or `Quiz` | `cancelled`, nothing published |
| the user wants changes | `changesRequested` back to `Draft` with `feedback` (unbounded: "iterate until the user approves") |
| a draft fails its check | `revise`; `checkFailed` after three rounds |
| `Fetch`'s or `Explore`'s output fails its check | `revise`; `checkFailed` after two rounds |
| no codebase where the parameter says | `noCodebase`: on without exploring |
| the tracker refuses a ticket | `stopped` to `ReportIncomplete`, end `publishIncomplete` |
| the record of the issues fails its check twice, or the publishing agent fails | `checkFailed`, `failed` to `ReportIncomplete`, end `publishIncomplete` |
| an agent fails elsewhere; a child fails | `failed`, `childFailed` |
| an answer of a form fits no rule | `reask`, by the engine |
| success | `published`: every approved ticket is in the tracker (both kinds of tracker: the caller's next act is the same) |

Done when: "until the user approves" is `Quiz`'s `approved` rule; "one file per ticket" `WriteTicketFiles`'s join; "one issue per ticket" `PublishIssues`'s rule.

Two sentences on one case: "Break the work into tracer bullet tickets" and "Don't force [a wide refactor] into a tracer bullet": the more specific wins; `Draft`'s prompt, a stand-in row and a `cases.json` case.
"set each ticket's Blocked by" (the template's section) and "Omit this section when blockers were set as native edges": the more specific wins; `edges`.

Outside resources: the tracker (`tracker`, `project`, `trackerDoc`), the codebase (`codebase`), the referenced document (`reference`). Fakes: `fixtures/`.

## Cast

| role | states | sends |
| --- | --- | --- |
| user (starts the run: `ToTickets`) | `AskSource`, `Quiz` | `newReference`, `planGiven`, `keepConversation`, `cancelled`, `approved`, `changesRequested` |
| agent | `Fetch`, `Explore`, `Draft`, `PublishIssues` | `fetched`, `unreadable`, `contextReady` (`Explore`), `noCodebase`, `drafted`, `published` (`PublishIssues`), `stopped` |
| implementing agent (out of run: `published`; assumed) | | |
| (decision) | `CheckSetup`, `FindSource`, `CheckExplored`, `ChooseTracker` | `configured`, `unconfigured`, `referenced`, `inContext`, `planMissing`, `contextReady` (`CheckExplored`), `explorationNeeded`, `toFiles`, `toIssues` |
| (join) | `WriteTicketFiles` | `published` (`WriteTicketFiles`) |
| (handler) | `ReportIncomplete`, `WriteFile` | `publishIncomplete`, `written` |

## Goals

- `ToTickets`'s outcome "every approved ticket is in the configured tracker with its blocking edges" (`published`): `Breakdown` (the approved `tickets`), `WriteTicketFiles` or `PublishIssues` (the tracker holds them).
- "the user is told to run the setup" (`unconfigured`): `CheckSetup`. "The user stopped it, nothing is published" (`cancelled`): `Context`, `Breakdown`. "publish-report.md names what was created and what was not" (`publishIncomplete`): `ReportIncomplete`. "An agent's work never passed its check, nothing is published" (`checkFailed`), "an agent could not work, nothing is published" (`failed`): `Context`, `Breakdown`. "A ticket's file was not written" (`childFailed`): `WriteTicketFiles`.
- `Context`'s outcome: "the plan is known" `FindSource`, `Fetch`, `AskSource`; "codebase.md when it was explored" `CheckExplored`, `Explore`.
- `Breakdown`'s outcome: "tickets with their blocking edges" `Draft`; "approved by the user" `Quiz`.
- Action "fetch it and read its full body and comments": `Fetch`, agent. "Explore the codebase": `Explore`, agent. "Quiz the user": `Quiz`, user. "Publish the approved tickets": `WriteTicketFiles` (engine), `PublishIssues` (agent). "make each ticket its sub-issue", "Apply the label": `PublishIssues`, agent.
