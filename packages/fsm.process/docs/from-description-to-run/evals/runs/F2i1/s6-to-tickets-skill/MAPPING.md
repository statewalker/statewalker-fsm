# MAPPING: to-tickets → `ToTickets`, `TicketFile`

"Owner n" is answer n in `questions-1.json`.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The issue tracker and triage label vocabulary should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `ToTickets/Configure` | a decision on the parameters; either one missing stops the run (owner 4), `notice` tells the user |
| "Work from whatever is already in the conversation context." | `Gather/UseConversation` | code: `source.md` from the parameter `context` |
| "If the user passes a reference (a spec path, an issue number or URL) as an argument" | `Gather/CheckReference` | a decision on the parameter `reference` |
| "fetch it and read its full body and comments" | `Gather/FetchReference` | agent work, checked, bounded |
| (engine) a reference that cannot be read (owner 1) | `Gather/AskReference` | a person's step: another reference, or the conversation alone |
| "Explore the codebase (optional)", "If you have not already explored the codebase, do so" | `CheckExplored`, `ExploreCode` | a decision on the parameter `explored`; agent work |
| "Ticket titles and descriptions should use the project's domain glossary vocabulary, and respect ADRs in the area you're touching." | `ExploreCode` (headings Glossary, Decisions), `Draft` | gathered by one prompt, applied by the other |
| "Look for opportunities to prefactor the code to make the implementation easier." | `ExploreCode` (heading Prefactoring) | the same agent work |
| "Break the work into **tracer bullet** tickets.", "Give each ticket its **blocking edges**" | `Draft` | agent work |
| "vertical, NOT a horizontal slice of one layer", "Any prefactoring should be done first", "sequence it as **expand–contract**" | `CheckBreakdown` | code: every checkable rule, its faults listed |
| (engine) a breakdown that keeps failing its check (owner 5) | `DecideFaulty` | a person's step |
| "Present the proposed breakdown as a numbered list.", "Ask the user" | `Quiz` | a person's step: title, blocked by, what it delivers, and the three questions |
| "**How** depends on the tracker" | `ChooseTracker` | a decision on `trackerKind` |
| "**Local files** → write one file per ticket" | `PublishFiles`, child `TicketFile/WriteTicket` | per-item children, a join; code writes each file |
| "**A real issue tracker** → publish one issue per ticket in dependency order (blockers first)" | `PublishIssues/CreateIssues` | agent work, its record checked |
| (engine) a publish that stops halfway (owner 5) | `PublishIssues/DecideResume` | a person's step |

## Sentences carried elsewhere

| source | where |
| --- | --- |
| "Make the change easy, then make the easy change." | quoted in `ExploreCode`'s prompt |
| "cuts a narrow but COMPLETE path through every layer (schema, API, UI, tests)" | `Draft`'s prompt; `CheckBreakdown` refuses a slice naming fewer than two layers (the full set depends on the project: the user judges the rest in `Quiz`) |
| "demoable or verifiable on its own" | `Draft`'s prompt; `CheckBreakdown` asks for at least one acceptance criterion |
| "sized to fit in a single fresh context window" | `Draft`'s prompt; no rule can check it: `Quiz` asks about the granularity |
| "First expand … Then migrate … Finally contract", "in a ticket blocked by every migrate batch" | `Draft`'s prompt (`kind`, `refactor`); `CheckBreakdown` checks each edge |
| "let them share an integration branch that all block a final integrate-and-verify ticket" | `Draft`'s prompt (`integrate`); `CheckBreakdown` checks its blockers |
| ".scratch/<feature-slug>/issues/<NN>-<slug>.md, numbered from `01` in dependency order" | `TicketFile/WriteTicket`'s path; `CheckBreakdown` checks the numbering |
| "one ticket per file, never a single combined file" | one `TicketFile` child per ticket |
| "Use the platform's native blocking relationship where it has one; otherwise set each ticket's "Blocked by"" | parameter `nativeBlocking`, `CreateIssues`' prompt; the record's `edges` checked |
| "If the source was an existing issue, make each ticket its sub-issue" | `parent` from `FetchReference`; `CreateIssues`' prompt; the record's `parent` checked |
| "Apply the `ready-for-agent` triage label unless instructed otherwise" | parameter `readyLabel` (the vocabulary's label, or the one the user instructed); the record's `label` checked |
| "Do NOT close or modify any parent issue." | `CreateIssues`' prompt; checked on path `real-issues` `files` `fixtures/.server/log.jsonl` |
| "avoid specific file paths or code snippets … Exception: if a prototype produced a snippet" | `Draft`'s prompt |
| "Work the **frontier**", "For a purely linear chain that means top to bottom" | out of scope: guidance for whoever takes the tickets up (owner 3) |
| "Break a plan, spec, or the current conversation"; `disable-model-invocation` | the process description; the front matter is the runtime's own |

## Required contents

| item | carried by |
| --- | --- |
| Quiz: Title, Blocked by, What it delivers | `Quiz`'s form message, from `tickets` |
| Quiz: granularity, edges, merge or split | `Quiz`'s form fields, into `feedback` |
| local template: title, What to build, Blocked by, Status, criteria | `TicketFile/WriteTicket`'s write, from its parameters |
| issue template: Parent, What to build, Acceptance criteria, Blocked by | `CreateIssues`' prompt |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| tracker or triage vocabulary missing | `unconfigured` end, `notice` |
| no reference passed | `notGiven` to `UseConversation`, which sends `inConversation` |
| the reference cannot be read | `unreadable`, or `incomplete` on the third failed check, to `AskReference`; `given` back to `FetchReference` (loop, unbounded: the user may decline); `conversationOnly` to `UseConversation` |
| already explored | `known` to `Draft`; else `unexplored` to `ExploreCode` |
| an agent's output malformed | `revise` back to it; on the third, `failed` (`ExploreCode`, `Draft`); on the second, `unverified` to `DecideResume` (`CreateIssues`: it only re-reads the tracker) |
| the breakdown has faults | `faulty` back to `Draft`; `stuck` on the third in a row, to `DecideFaulty`: `retry` or `cancelled` |
| "Iterate until the user approves the breakdown" | `changesAsked` back to `Draft` (loop, unbounded); `reask` when nothing to change is named; `approved` |
| the user drops the work before approval (owner 2) | `cancelled` end, nothing published |
| the tracker refuses an operation, or the agent fails halfway | `halted`, `unverified`, `failed` to `DecideResume`; `resume` back to `CreateIssues` with `published`, so nothing is created twice; `publishingStopped` end |
| an agent fails earlier | `failed` end |
| success | `published` end, for files and issues alike (the caller's next act is the same) |

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the issue tracker | `trackerKind`, `trackerDoc`, `nativeBlocking`, `readyLabel` | `fixtures/bin/trk` (issues, blocks, sub-issues, labels, a log) |
| the codebase | `repository`, `explored` | `fixtures/repos/reader` |
| the reference | `reference` | issue #12 of the fake tracker |

## Cast

| role | states | sends |
| --- | --- | --- |
| user (starts the run) | `AskReference`, `DecideFaulty`, `Quiz`, `DecideResume` | `given` (`AskReference`), `conversationOnly`, `retry`, `cancelled`, `approved`, `changesAsked`, `resume`, `publishingStopped` |
| ticket writer | `FetchReference`, `ExploreCode`, `Draft`, `CreateIssues` | `fetched`, `unreadable`, `mapped`, `drafted`, `published` (`CreateIssues`) |
| (check) | `CheckBreakdown`, `FetchReference`, `ExploreCode`, `Draft`, `CreateIssues` | `sliced`, `faulty`, `stuck`, `revise`, `incomplete`, `unverified`, `halted`, `failed` |
| (decision) | `Configure`, `CheckReference`, `CheckExplored`, `ChooseTracker` | `configured`, `unconfigured`, `given` (`CheckReference`), `notGiven`, `known`, `unexplored`, `localFiles`, `issueTracker` |
| (handler) | `UseConversation`, `WriteTicket` | `inConversation`, `written` |
| (join) | `PublishFiles` | `published` (`PublishFiles`) |

## Goals

- `ToTickets`' outcome "every ticket of the breakdown the user approved is published with its blocking edges" (`published`): `Gather` (the source), `ExploreCode` (vocabulary, ADRs, prefactoring), `Draft` and `CheckBreakdown` (the tickets and edges), `Quiz` (the approval), `ChooseTracker`, `PublishFiles` with `TicketFile` or `PublishIssues`; "notice tells the user what to run" (`unconfigured`): `Configure`; nothing published, the user dropped the work (`cancelled`): `AskReference`, `DecideFaulty`, `Quiz`; published in part, `published` naming what the tracker holds (`publishingStopped`): `DecideResume`; an agent could not work (`failed`): `FetchReference`, `ExploreCode`, `Draft`.
- `Gather`'s outcome "source.md holds the reference or the conversation; parent names the issue": `FetchReference`, `UseConversation`; `CheckReference` and `AskReference` choose between them.
- `PublishIssues`' outcome "published records every ticket's issue, blockers, label and parent": `CreateIssues`; "records those published so far": `CreateIssues`, `DecideResume`.
- Actions: "tell the user to run /setup-matt-pocock-skills": `Configure` (decision); "ask the user": `Quiz` (user); "publish": `WriteTicket` (handler), `CreateIssues` (ticket writer).
