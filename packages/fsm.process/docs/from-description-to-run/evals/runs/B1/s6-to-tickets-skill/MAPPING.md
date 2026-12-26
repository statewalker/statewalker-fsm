# MAPPING

Source: the agent skill `to-tickets`. Root process `ToTickets`; child `TicketFile`, one per local ticket file.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The issue tracker and triage label vocabulary should have been provided to you" | `CheckSetup` | a decision on the parameters `tracker` and `labels` |
| "If not, tell the user to run `/setup-matt-pocock-skills`" | `TellSetup` | a notice, `report.md`, then the end `unconfigured` |
| "Work from whatever is already in the conversation context" | `FindPlan` | a decision; the text is the parameter `conversation`, read by `Explore` and `Draft` |
| "If the user passes a reference … fetch it and read its full body and comments" | `Fetch` | agent work, checked, bounded; only when `reference` is given |
| (engine) nothing given, or a reference that cannot be read | `TellNoPlan` | a notice, `report.md`, then the end `noPlan` |
| "If you have not already explored the codebase" | `CheckExplored` | a decision on `codebaseExplored` |
| "Explore the codebase (optional)", "Look for opportunities to prefactor the code" | `Explore` | agent work, checked, bounded |
| "Draft vertical slices", "Give each ticket its blocking edges", "Wide refactors are the exception" | `Draft` | agent work, checked, bounded |
| "Quiz the user", "Iterate until the user approves the breakdown" | `Quiz` | a person's step, three choices, a decision and a text |
| "How depends on the tracker" | `ChooseTracker` | a decision on `tracksLocally`, set by `CheckSetup` |
| "Local files → write one file per ticket" | `WriteTickets`, child `TicketFile` (`WriteFile`) | per-item children, a join; the file is a table `write` |
| "A real issue tracker (GitHub, Linear, …) → publish one issue per ticket" | `PublishIssues` | agent work in the outside tracker, its record checked |
| "Work the frontier: any ticket whose blockers are all done" | `TellPublished` | `report.md`: the published tickets, and those that can start now |
| (engine) a publication that stops part way | `TellShortfall` | `report.md`: what is published and what is not, then the end `incomplete` |

## Sentences carried inside a state

| source | where |
| --- | --- |
| "Ticket titles and descriptions should use the project's domain glossary vocabulary, and respect ADRs" | `Explore` writes both to `codebase.md`; the `Draft` prompt, "Wording" |
| "Make the change easy, then make the easy change" | the prompts of `Explore` and `Draft` |
| "narrow but COMPLETE path through every layer" | the `Draft` prompt; its rule: each slice's `layers` holds all the work's `layers` |
| "demoable or verifiable on its own" | the `Draft` prompt; its rule: every ticket has acceptance criteria |
| "sized to fit in a single fresh context window" | the `Draft` prompt; judged by the user in `Quiz` (granularity): no rule can measure it |
| "Any prefactoring should be done first" | the `Draft` prompt; its rule: prefactor tickets have the lowest numbers |
| "A ticket with no blockers can start immediately" | `blockedBy` `[]`; the words "None (can start immediately)" in `Quiz`, `WriteFile` and the `PublishIssues` prompt |
| "expand", "migrate … each batch its own ticket blocked by the expand", "contract … blocked by every migrate batch" | the `Draft` prompt; its rule on `kind`, `refactor` and `blockedBy` |
| "share an integration branch that all block a final integrate-and-verify ticket" | the `Draft` prompt; its rule on `branch` and the `verify` ticket |
| "keeping CI green batch to batch", "green is promised only there" | the `Draft` prompt only: it is about later work on the tickets |
| "Present the proposed breakdown as a numbered list": title, blocked by, what it delivers | the message of `Quiz` |
| "Does the granularity feel right?", "Are the blocking edges correct", "Should any tickets be merged or split further?" | one choice each in the form of `Quiz` |
| "numbered from `01` in dependency order (blockers first)" | the rule of `Draft` (a blocker has a smaller number); `WriteFile`'s path |
| "in dependency order (blockers first) so each ticket's blocking edges can reference real identifiers" | the `PublishIssues` prompt; its rule: each issue's `blockedBy` holds its blockers' identifiers |
| "native blocking relationship where it has one; otherwise set each ticket's 'Blocked by'" | the parameter `tracker.nativeBlocking`; the `PublishIssues` prompt; its rule on `edges` |
| "If the source was an existing issue, make each ticket its sub-issue" | `parentIssue`, from `Fetch`; the `PublishIssues` prompt; its rule on `parent` |
| "Apply the `ready-for-agent` triage label unless instructed otherwise" | `label`, set by `CheckSetup` from `labels` and `labelInstead`; the rule of `PublishIssues` on `label` |
| "Do NOT close or modify any parent issue" | the prompts of `PublishIssues` and `Fetch`; no rule can see it (RESULT.md) |
| the local ticket template | `WriteFile`: title, what to build, blocked by, status, a checkbox per criterion |
| the issue template, with its omissions (Parent, Blocked by) | the `PublishIssues` prompt |
| "one ticket per file, never a single combined file" | one `TicketFile` per ticket |
| "avoid specific file paths or code snippets", and the prototype exception | the `Draft` prompt, "Wording" |
| "the tickets are agent-grabbable by construction" | out of scope: a reason, not work |
| "disable-model-invocation: true" | out of scope: the source's own runtime |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| tracker or labels not given, or a real tracker without project, doc or word on native blocking | `CheckSetup` `setupMissing` to `TellSetup`: end `unconfigured` |
| a reference and a conversation both given | `FindPlan` `referenced`: both are read by `Draft` |
| a conversation alone | `FindPlan` `inConversation` |
| neither given | `FindPlan` `nothingGiven` to `TellNoPlan`: end `noPlan` |
| the reference cannot be read | `Fetch` `unreadable` to `TellNoPlan`: end `noPlan` |
| the codebase was already explored | `CheckExplored` `explored`, straight to `Draft`; else `unexplored` |
| the user asks for changes | `Quiz` `changesAsked` back to `Draft`, with `feedback` (loop, unbounded: "until the user approves") |
| approve with a doubt, or revise without saying what | `Quiz` asked again by the engine (`reask`), its message saying why |
| the user declines the quiz | `Quiz` `cancelled`: end `cancelled`, nothing published (the source names no such end) |
| an output of `Fetch`, `Explore` or `Draft` fails its check | `revise`, back to the state; the end `checkFailed` on the third (loop, bounded) |
| `Fetch`, `Explore` or `Draft` cannot work | the end `failed` |
| the record of `PublishIssues` fails its check | `revise` once, to read the tracker again and correct the record only; then `checkFailed` to `TellShortfall` |
| the tracker refuses, or the agent stops | `PublishIssues` `stopped`, or `failed`, to `TellShortfall`: end `incomplete` |
| a local ticket has no file | `WriteTickets` `fileMissing`, or `childFailed`, to `TellShortfall`: end `incomplete` |
| success, on local files and on a real tracker | `written`, or `created`, to `TellPublished`: end `published` |

## Outside resources

| resource | carried by |
| --- | --- |
| the project's repository | the parameter `repo`; only read |
| the reference (a spec, an issue, a page) | the parameter `reference`; only read |
| the issue tracker, and its doc | the parameter `tracker`; written by `PublishIssues` only |
| the local ticket files | the run's shared data, at the source's relative path (RESULT.md, departures) |

## Cast

| role | states | sends |
| --- | --- | --- |
| user (starts the run) | `Quiz` | `approved`, `changesAsked`, `cancelled` |
| agent | `Fetch`, `Explore`, `Draft`, `PublishIssues` | `fetched`, `unreadable`, `mapped`, `drafted`, `created`, `stopped`, `failed` (engine) |
| implementer (out of run: takes the tickets after `published`) | - | - |
| (check) | `CheckSetup`, `Fetch`, `Explore`, `Draft`, `PublishIssues` | `configured`, `setupMissing`, `revise`, `checkFailed` |
| (decision) | `FindPlan`, `CheckExplored`, `ChooseTracker` | `referenced`, `inConversation`, `nothingGiven`, `explored`, `unexplored`, `localFiles`, `issueTracker` |
| (handler) | `TellSetup`, `TellNoPlan`, `TellPublished`, `TellShortfall`, `WriteFile` | `unconfigured`, `noPlan`, `published`, `incomplete`, `written` (`WriteFile`) |
| (join) | `WriteTickets` | `written` (`WriteTickets`), `fileMissing`, `childFailed` (engine) |

## Goals

- "every ticket of the breakdown the user approved" (`published`): `Draft` makes it, `Quiz` has the user approve it.
- "is on the configured tracker with its blocking edges" (`published`): `WriteTickets` and `TicketFile` (one file per ticket), or `PublishIssues` (one issue per ticket).
- "`report.md` lists them with those that can start now" (`published`): `TellPublished`.
- "`report.md` says what is missing": the setup (`unconfigured`): `TellSetup`; the plan (`noPlan`): `TellNoPlan`; the tickets not published (`incomplete`): `TellShortfall`.
- The user stopped before anything was published (`cancelled`): `Quiz`.
- The agent's output failed its check three times, nothing published (`checkFailed`): `Fetch`, `Explore`, `Draft`.
- The agent could not work, nothing published (`failed`): `Fetch`, `Explore`, `Draft`.
- `TicketFile`'s outcome "the ticket's file is in the run's shared data" (`written`): `WriteFile`.
- Actions: "fetch it" `Fetch` (agent); "explore" `Explore` (agent); "break the work" `Draft` (agent); "quiz the user" `Quiz` (user); "publish" `WriteTickets`, `PublishIssues` (agent).
