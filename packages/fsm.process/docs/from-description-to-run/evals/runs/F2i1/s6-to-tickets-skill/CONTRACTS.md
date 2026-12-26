# Contracts

Cells as `contract.mjs show` prints them. A start parameter is a cell only where two or more states declare it as an input (the tool's rule); the parameters each table leaf reads by `params.*` are in brackets.

## Level 1 (`ToTickets`)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `ToTickets/Configure` | "The issue tracker and triage label vocabulary should have been provided to you" | – [trackerKind, trackerDoc, readyLabel] | – (`notice` is local) | `configured`, `unconfigured` | (decision) |
| `ToTickets/Gather` | "1. Gather context" | `file:/source.md` (its own output, checked), `var:repository`, `var:trackerDoc` [context, reference] | `file:/source.md`, `var:parent` | `inConversation`, `fetched`, `cancelled`, `failed` | user, ticket writer |
| `ToTickets/Understand` (group `CheckExplored`, `ExploreCode`) | "2. Explore the codebase (optional)" | `file:/source.md`, `file:/findings.md` (its own output, checked), `var:context`, `var:repository` [explored] | `file:/findings.md` | `known`, `mapped`, `failed` | ticket writer |
| `ToTickets/Slice` (group `Draft`, `CheckBreakdown`, `DecideFaulty`) | "3. Draft vertical slices" | `file:/source.md`, `file:/findings.md`, `var:context`, `var:tickets`, `var:feedback` | `var:feature`, `var:tickets`, `var:feedback` | `sliced`, `cancelled`, `failed` | ticket writer, user |
| `ToTickets/Quiz` | "4. Quiz the user" | `var:tickets` | `var:feedback` | `approved`, `changesAsked`, `cancelled` | user |
| `ToTickets/ChooseTracker` | "How depends on the tracker" | – [trackerKind] | – | `localFiles`, `issueTracker` | (decision) |
| `ToTickets/PublishFiles` | "Local files → write one file per ticket" | `var:feature`, `var:tickets` [readyLabel] | – (spawns `TicketFile`) | `published` | (join) |
| `ToTickets/PublishIssues` | "A real issue tracker → publish one issue per ticket" | `var:tickets`, `var:parent`, `var:trackerDoc` [readyLabel, nativeBlocking] | – (`published`, `problem` are local) | `published`, `publishingStopped` | ticket writer, user |

## Child process `TicketFile`

Parameters `feature`, `number`, `title`, `delivers`, `criteria`, `blockers`, `status`; end `written`; exports `.scratch/*/issues/*-*.md`.

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `TicketFile/WriteTicket` | "one ticket per file", the local ticket template | – | `shared:.scratch/*/issues/*-*.md` | `written` | (handler) |

## Level 2

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `Gather/CheckReference` | "If the user passes a reference" | – [reference] | `var:sourceRef` | `given`, `notGiven` | (decision) |
| `Gather/FetchReference` | "fetch it and read its full body and comments" | `file:/source.md`, `var:sourceRef`, `var:repository`, `var:trackerDoc` | `file:/source.md`, `var:parent`, `var:fetchProblem` | `fetched`, `unreadable`, `incomplete`, `failed` | ticket writer |
| `Gather/AskReference` | owner 1 | `var:sourceRef`, `var:fetchProblem` | `var:sourceRef` | `given`, `conversationOnly`, `cancelled` | user |
| `Gather/UseConversation` | "whatever is already in the conversation context" | – [context] | `file:/source.md`, `var:parent` | `inConversation` | (handler) |
| `CheckExplored` | "If you have not already explored the codebase" | – [explored] | `file:/findings.md` | `known`, `unexplored` | (decision) |
| `ExploreCode` | "do so to understand the current state of the code" | `file:/source.md`, `file:/findings.md`, `var:context`, `var:repository` | `file:/findings.md` | `mapped`, `failed` | ticket writer |
| `Draft` | "Break the work into tracer bullet tickets" | `file:/source.md`, `file:/findings.md`, `var:context`, `var:tickets`, `var:feedback` | `var:feature`, `var:tickets` | `drafted`, `failed` | ticket writer |
| `CheckBreakdown` | the vertical-slice rules, expand–contract | `var:tickets` | – (`faults.md`, `tries` are local) | `sliced`, `faulty`, `stuck` | (check) |
| `DecideFaulty` | owner 5 | `var:tickets` | `var:feedback` | `retry`, `cancelled` | user |
| `PublishIssues/CreateIssues` | "publish one issue per ticket in dependency order" | `var:tickets`, `var:parent`, `var:trackerDoc`, `var:published` | `var:published`, `var:problem` | `published`, `halted`, `unverified`, `failed` | ticket writer |
| `PublishIssues/DecideResume` | owner 5 | `var:tickets`, `var:published`, `var:problem` | – | `resume`, `publishingStopped` | user |

## Change log

Before the first freeze (step 2, no restart): the owner's answers replaced `Gather`'s outcome `unreadable` by `cancelled`, added `cancelled` to `Slice` and `Quiz` and `publishingStopped` to `PublishIssues`.

| round | part | change | cause | owner, restart from |
| --- | --- | --- | --- | --- |
| 1 | `Configure`, `Gather`, `Understand`, `Slice`, `ChooseTracker`, `PublishIssues` | + reads: start parameters, and an output its own rule checks | "fetch it" needs the tracker's operations and the codebase; the rough stubs declared no parameter | `ToTickets`, level 1 |
| 2 | `Configure`, `Gather`, `ChooseTracker`, `PublishIssues` | − reads: parameters read by `params.*` alone, no longer declared as inputs | D5 counted them as data crossing `Gather` | `ToTickets`, level 1 |
| 3 | `Gather/FetchReference` | + outcome `incomplete` | "full body and comments": a text that keeps failing its check is not the agent's claim `unreadable` | `Gather`, level 2 |
