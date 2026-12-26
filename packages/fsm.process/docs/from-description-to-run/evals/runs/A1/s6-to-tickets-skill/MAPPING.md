# MAPPING: to-tickets → `ToTickets`

One root process, no children. Every key below is the chart's own.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The issue tracker and triage label vocabulary should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`" | `CheckSetup` | a decision on `tracker`, `readyLabel` and (real tracker) `project`; the notice is `notice.md`, a composed file; end `unconfigured` |
| "Work from whatever is already in the conversation context. If the user passes a reference …" | `ChooseSource` | a decision on `reference` and `conversation` |
| "fetch it and read its full body and comments" | `Fetch` | agent work; `reference.md` with `## Body` and `## Comments` |
| "(optional) If you have not already explored the codebase" | `CheckExplored` | a decision on `explored` and `repo` |
| "do so to understand the current state of the code … domain glossary vocabulary … ADRs … Look for opportunities to prefactor" | `Explore` | agent work; `codebase.md`, one section per item |
| "Break the work into tracer bullet tickets … Give each ticket its blocking edges" | `Draft` | agent work; `tickets`, checked by its table |
| "Present the proposed breakdown as a numbered list … Ask the user … Iterate until the user approves the breakdown" | `Quiz` | a person's step; loop back to `Draft` |
| "How depends on the tracker" | `ChooseTracker` | a decision on `tracker` |
| "Local files → write one file per ticket … numbered from `01` in dependency order" | `WriteTicket` | a composed file per item, one visit per ticket (`position`) |
| "A real issue tracker → publish one issue per ticket in dependency order" | `Publish` | agent work acting on the outside tracker; returns the record `published` |

## Sentences moved or left out

| source | where, why |
| --- | --- |
| "Ticket titles and descriptions should use the project's domain glossary vocabulary, and respect ADRs" | `Draft` prompt; `Explore` supplies both in `codebase.md` (`## Vocabulary`, `## Decisions`) |
| "Make the change easy, then make the easy change"; "Any prefactoring should be done first" | `Explore` (`## Prefactoring`); `Draft` rule: every `prefactor` ticket is numbered before the others |
| "a narrow but COMPLETE path through every layer … NOT a horizontal slice of one layer" | `Draft`: `layers` per ticket; rule: a `slice` crosses two or more. Whether it is every layer the project has is the agent's judgement, shown to the user |
| "demoable or verifiable on its own" | `Draft`: `criteria` per ticket, rule: at least one |
| "sized to fit in a single fresh context window" | `Draft` prompt; no table can measure it: the user judges it in `Quiz` ("granularity") |
| "A ticket with no blockers can start immediately" | shown in the `Quiz` list and in each file ("None (can start immediately)") |
| "Wide refactors … expand–contract … each batch its own ticket blocked by the expand … contract … blocked by every migrate batch" | `Draft`: `kind` (`expand`, `migrate`, `contract`) and `refactor` per ticket, rules on their edges |
| "let them share an integration branch that all block a final integrate-and-verify ticket" | `Draft`: `kind` `verify`, rule: blocked by every migrate batch of its refactor |
| "Vertical slices" against "Wide refactors are the exception to vertical slicing" | the more specific wins: the layers rule holds for `slice` only; `Draft` prompt, the refactor stand-in row, case "wide refactor" |
| "avoid specific file paths or code snippets … Exception: if a prototype produced a snippet" | `Draft` prompt; `snippet` per ticket, empty unless from a prototype. A soft rule: not checked |
| "Apply the `ready-for-agent` triage label unless instructed otherwise" | `readyLabel` (the tracker's string) and `applyLabel` (default true); `Publish` rule |
| "native blocking relationship where it has one; otherwise set each ticket's \"Blocked by\"" | `nativeBlocking` parameter; `Publish` rule, both ways |
| "If the source was an existing issue, make each ticket its sub-issue" | `sourceIssue` from `Fetch`; `Publish` rule on `parent` |
| "Do NOT close or modify any parent issue" | `Publish` prompt; the fake tracker logs such writes, the real path checks there are none |
| "Work the frontier: any ticket whose blockers are all done" | out of scope: how the tickets are worked after they are published |
| "Use the per-ticket file template below: one ticket per file, never a single combined file" | `WriteTicket`'s `write`, one path per ticket |
| front matter `disable-model-invocation`, `description` | out of scope: only the source's runtime needs it |

## Required contents

| list | carried by |
| --- | --- |
| quiz list: Title, Blocked by, What it delivers | `tickets[].title`, `.blockedBy`, `.delivers`, in the message of `Quiz` |
| quiz questions: granularity, blocking edges, merge or split | three fields of `Quiz`; the answers reach `Draft` as `feedback` |
| local template: heading, What to build, Blocked by, Status, criteria | `WriteTicket`'s `write` from `tickets` |
| issue template: Parent, What to build, Acceptance criteria, Blocked by | `Publish` prompt, from `tickets`, `sourceIssue`, `nativeBlocking` |

## Done when, otherwise, loops, ends

| row | rule or route |
| --- | --- |
| tracker or label vocabulary missing | `unconfigured` end |
| neither a conversation nor a reference (engine) | `noSource` end, from `ChooseSource`, `status` `nothingGiven` |
| the reference cannot be found (engine) | `noSource` end, from `Fetch`, `status` `referenceNotFound` |
| `reference.md` lacks its body or comments | `revise` back to `Fetch`, two rounds, then `checkFailed` |
| exploring fails or its notes are incomplete | the step is optional: `failed` and `checkFailed` go on to `Draft` |
| the breakdown breaks a rule | `revise` back to `Draft`, three rounds, then `checkFailed` |
| "Iterate until the user approves": loop through a person | `changesAsked` back to `Draft`, unbounded |
| the user asks for changes and names none | `reask` |
| the user declines the quiz | `cancelled` end, nothing published |
| more tickets to write (loop per item) | `next` back to `WriteTicket`, bounded by the number of tickets |
| the publishing record is wrong | `revise` back to `Publish` once, to correct the record only, then `checkFailed` |
| the tracker refuses part of the work | `partlyPublished` end, `published` naming what the tracker holds |
| an agent fails | `failed` end (`Fetch`, `Draft`, `Publish`) |

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the codebase | `repo` | `fixtures/repos/library` |
| the issue tracker | `tracker`, `project` | `fixtures/bin/gh` |
| the tracker doc `/setup-matt-pocock-skills` writes | `trackerDoc` | `fixtures/docs/issue-tracker.md` |
| the reference | `reference` | issue 7 of the fake tracker |

## Cast

| role | states | sends |
| --- | --- | --- |
| user (starts the run: `ToTickets`) | `Quiz` | `approved`, `changesAsked`, `cancelled` |
| agent | `Fetch`, `Explore`, `Draft`, `Publish` | `noSource` (`Fetch`), `partlyPublished` |
| issue tracker | `Fetch`, `Publish` | |
| (check) | `Fetch`, `Explore`, `Draft`, `Publish` | `fetched`, `explored`, `drafted`, `published` (`Publish`), `revise`, `checkFailed` |
| (decision) | `CheckSetup`, `ChooseSource`, `CheckExplored`, `ChooseTracker` | `configured`, `unconfigured`, `referenced`, `conversationOnly`, `noSource` (`ChooseSource`), `unexplored`, `nothingToExplore`, `localFiles`, `issueTracker` |
| (handler) | `WriteTicket` | `next`, `published` (`WriteTicket`) |

## Goals

- `ToTickets`: "every approved ticket is published with its blocking edges" (`published`): `Draft` (the tickets and edges), `Quiz` (the approval), `WriteTicket` (one file per ticket) or `Publish` (one issue per ticket).
- "when the tracker took only some, `published` names them" (`partlyPublished`): `Publish`.
- "when the setup is missing, notice.md tells the user what to run" (`unconfigured`): `CheckSetup`.
- "when there is nothing to break up, status says why" (`noSource`): `ChooseSource`, `Fetch`.
- the user stopped, nothing published (`cancelled`): `Quiz`.
- the work never passed its check (`checkFailed`): `Fetch`, `Draft`, `Publish`; the agent could not work (`failed`): the same.
- actions: "fetch it": `Fetch`, agent; "explore": `Explore`, agent; "break the work": `Draft`, agent; "approves": `Quiz`, user; "write one file per ticket": `WriteTicket`, handler; "publish one issue per ticket", "make each ticket its sub-issue", "apply the label": `Publish`, agent.
