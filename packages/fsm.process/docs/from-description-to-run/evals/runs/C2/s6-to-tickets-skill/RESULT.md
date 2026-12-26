# RESULT: To Tickets

The Designer ran the check six times (four in the first visit, two after the send-back), each with its own `validate --strict`. The last run had no hard and no advisory finding, and its 11 generated smoke paths passed. Everything was run with scripted stand-ins, never with a real agent.

## Processes

One process, `ToTickets`. It breaks a plan, a spec or a conversation into tracer-bullet tickets with their blocking edges, agrees them with the user and publishes them. It spawns no child process.

| state | what it does |
| --- | --- |
| `CheckSetup` | decision: were the tracker and the label vocabulary given |
| `TellToRunSetup` | writes `setup-needed.md` |
| `GatherContext` | agent (small, low): writes the whole material to `source.md`, handed on as `sourceText` |
| `AskForSource` | form: a readable reference or the text itself |
| `CheckExplored` | decision: is there a codebase still to explore |
| `ExploreCodebase` | agent (normal, medium): `codebaseNotes` with current state, glossary, ADRs, prefactoring |
| `DraftTickets` | agent (big, high): drafts the breakdown, and redrafts it from the user's comments |
| `QuizUser` | form: approve, or send back with comments |
| `ChooseTracker` | decision: local files or a real tracker |
| `PublishLocalFiles` | writes one ticket file per visit, blockers first |
| `PublishToTracker` | agent (normal, medium): one issue per ticket, blockers first |
| `ListPublished` | writes `published-tickets.md` |
| `ListIncomplete` | writes `publish-incomplete.md` |

Ends: `published`, `setupNeeded`, `cancelled`, `publishIncomplete`, `checkFailed` (an agent's output failed its check to the bound) and `failed` (an agent could not work).

## Owner answers

| question | answer that held | honoured by |
| --- | --- | --- |
| q1 | With nothing to break down, or an unreadable reference, ask for a reference or the text until the user gives one or declines; never invent tickets | `GatherContext` `sourceUnusable` to `AskForSource`; `sourceGiven` goes back, a decline ends `cancelled` |
| q2 | The user can stop at any round, with nothing published; no limit on rounds | `QuizUser` decline ends `cancelled`; `sentBack` to `DraftTickets` has no bound |
| q3 (assumption) | Stop at the refused ticket, keep the issues created, no automatic retry, list created, refused and not attempted | `PublishToTracker` `ticketRefused`, `ListIncomplete`, end `publishIncomplete` |
| q4 | The run ends once the tickets are published; the frontier sentence is for whoever picks them up | end `published`; no implementing state |
| q5 (assumption) | Tell the user to run the setup and end, before any drafting | `CheckSetup` is the first state; `TellToRunSetup`, end `setupNeeded` |

## Ambiguities and decisions

- **Exploring is "(optional)", and "If you have not already explored the codebase, do so".** The second holds: exploring is skipped only when notes are given or there is no codebase.
- **Only one of tracker and label vocabulary given.** Counts as not provided, for local files too.
- **Every ticket a vertical slice, and "Wide refactors are the exception".** The exception holds: expand, migrate, contract, with an integrate ticket only when the batches cannot stay green alone.
- **"native blocking links on a real tracker", and "where it has one; otherwise".** Native where the tracker has it, else the "Blocked by" text; one way for the whole run.
- **"make each ticket its sub-issue", and "Do NOT close or modify any parent issue".** The sub-issue link is made; the parent's title, body, labels and state stay untouched.
- **"unless instructed otherwise" for the label.** Applies to real trackers only; local files always carry `ready-for-agent`.
- **"the numbers/titles" in a local "Blocked by".** Both are written.
- **The feature slug.** The source does not say who picks it; `DraftTickets` does.
- **The conversation context.** A run has no chat of its own, so it is a start parameter.
- **"GitHub, Linear, …" (a narrowing).** Any `kind` other than `local` is a real tracker, provided the agent can work with it through the commands or web calls of its tracker doc (`tracker.operations`).
- **How often a failed check is sent back.** Not in the source: three calls at most; two for `PublishToTracker`, whose prompt limits the second to re-reading the tracker and correcting the record.
- **What the user gets at the end.** The source names no report; the two list files are an addition.

## Outside resources

| resource | fake |
| --- | --- |
| issue tracker | `fixtures/bin/gh`, a small GitHub command line for `acme/shop`, with `fixtures/docs/issue-tracker.md` as tracker doc |
| reference to break down | issue 12 in the fake tracker; `fixtures/docs/gift-cards.md` as a spec file |
| codebase, glossary, ADRs | `fixtures/repo`, made a git repository by `fixtures/setup.sh` |
| `.scratch/<feature-slug>/issues/` | none needed: the run's own files, at the same relative path |

`/setup-matt-pocock-skills` is never called; the user is told to run it.

## Departures

- **Local ticket files are not read back.** A rule reads only literal paths, and these are computed. The chart composes each file from the approved ticket.
- **The tracker is not read by a rule.** The agent's record is checked against the breakdown (numbers, titles, blockers, label, parent), not against the tracker.
- **Judgements left to the prompt and the user:** that a slice is narrow, fits one context window and avoids file paths. The rules check more than one layer per slice, a way to demonstrate it, acceptance criteria, and the order of the blocking edges.
- **One agent call publishes all tickets.** If it crashes midway, the run ends `failed` and the issues already created are recorded only in the tracker.

## Findings left

No finding is contested. The Reviewer accepted the library with two minor findings, both open:

- **No path takes `ExploreCodebase` to `explored`.** The generated paths share start parameters that already give `codebaseNotes`. The Reviewer ran a temporary path without them, which passed.
- **The paths check routes and visits, not the values carried between states.** The check lists 12 such crossings, so no path asserts the content of the ticket files, `published-tickets.md` or `publish-incomplete.md`. In my visits I read examples of all three from smoke runs, but no check repeats that.

Both fixes are hand-written paths, which this role was told not to write.

## Untested

- **Real agents:** the four prompts, and the quality of the notes, tickets and issues they lead to. No `real-*` path was written or run.
- **Real trackers:** GitHub, Linear or any other. The fake `gh` was tried by hand only (view, create, a refused label, a blocking link, a sub-issue link); the stand-ins do not call it.
- **Trackers without native blocking:** no smoke path publishes with the "Blocked by" text.
- **Wide refactors and prefactoring:** no stand-in drafts such tickets, so those checks have not been shown to accept a good breakdown.
- **Send-backs by a check, and the ends `checkFailed` and `failed`:** no generated path covers them; they rest on the route and rule checks.
- **Successful publishing of one or three tickets to a tracker:** the stand-in rows exist, but no path plays them.
- **Cases chosen by path name:** the unreadable reference, the refused ticket, and the one-ticket redraft of `smoke-ToTickets-published-3` are picked by the path's name, because the inputs are the same. These paths prove the routes, not that an agent would recognise the case.

## Check (alternative C)

`tools/check-c.sh` on the final work folder: hard findings send work back without review; advisory ones went to the Reviewer.

```
validate --strict: 0 error(s), 0 warning(s)
build: ok
routes: ok (ToTickets 36 pairs, 15 covering routes)
cases: ok (13 table leaves, 11127 cases, 6 from cases.json)
paths-needed: 12 crossings, 12 no path checks
dataflow: ok (18 required reads checked on every route)
covering routes of ToTickets (15; 11 smoke paths):
  CheckSetup:provided → GatherContext:gathered → CheckExplored:alreadyExplored → DraftTickets:drafted → QuizUser:approved → ChooseTracker:localFiles → PublishLocalFiles:ticketWritten → PublishLocalFiles:filesPublished → ListPublished:published
  CheckSetup:provided → GatherContext:gathered → CheckExplored:notExplored → ExploreCodebase:revise → ExploreCodebase:explored → DraftTickets:failed
  CheckSetup:provided → GatherContext:gathered → CheckExplored:alreadyExplored → DraftTickets:drafted → QuizUser:approved → ChooseTracker:realTracker → PublishToTracker:revise → PublishToTracker:ticketRefused → ListIncomplete:publishIncomplete
  CheckSetup:provided → GatherContext:sourceUnusable → AskForSource:sourceGiven → GatherContext:failed
  CheckSetup:notProvided → TellToRunSetup:setupNeeded
  CheckSetup:provided → GatherContext:sourceUnusable → AskForSource:reask → AskForSource:cancelled
  CheckSetup:provided → GatherContext:revise → GatherContext:gathered → CheckExplored:notExplored → ExploreCodebase:failed
  CheckSetup:provided → GatherContext:gathered → CheckExplored:alreadyExplored → DraftTickets:drafted → QuizUser:reask → QuizUser:cancelled
  CheckSetup:provided → GatherContext:gathered → CheckExplored:alreadyExplored → DraftTickets:revise → DraftTickets:revise → DraftTickets:checkFailed
  CheckSetup:provided → GatherContext:revise → GatherContext:revise → GatherContext:checkFailed
  CheckSetup:provided → GatherContext:gathered → CheckExplored:notExplored → ExploreCodebase:revise → ExploreCodebase:revise → ExploreCodebase:checkFailed
  CheckSetup:provided → GatherContext:gathered → CheckExplored:alreadyExplored → DraftTickets:drafted → QuizUser:approved → ChooseTracker:realTracker → PublishToTracker:failed
  CheckSetup:provided → GatherContext:gathered → CheckExplored:alreadyExplored → DraftTickets:drafted → QuizUser:sentBack → DraftTickets:failed
  CheckSetup:provided → GatherContext:gathered → CheckExplored:alreadyExplored → DraftTickets:drafted → QuizUser:approved → ChooseTracker:realTracker → PublishToTracker:issuesPublished → ListPublished:published
  CheckSetup:provided → GatherContext:gathered → CheckExplored:alreadyExplored → DraftTickets:drafted → QuizUser:approved → ChooseTracker:realTracker → PublishToTracker:revise → PublishToTracker:checkFailed
rule cases (one per leaf and event):
  ToTickets/CheckSetup:provided ← {"tracker":{"kind":"github","location":"acme/shop","operations":"$FIXTURES/docs/issue-tracker.md","nativeBlocking":true},"labelVocabulary":["needs-triage","needs-info","ready-for-agent","ready-for-hum
  ToTickets/CheckSetup:notProvided ← {"tracker":{"location":"acme/shop","operations":"$FIXTURES/docs/issue-tracker.md","nativeBlocking":true},"labelVocabulary":["needs-triage","needs-info","ready-for-agent","ready-for-human","wontfix"],"
  ToTickets/TellToRunSetup:setupNeeded ← {"tracker":{"kind":"github","location":"acme/shop","operations":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s6-to-tickets-skill/work/.home/smoke-ToTickets-cancelled-2/world/docs/issue-tracker.md"
  ToTickets/GatherContext:revise ← {"tracker":{"kind":"github","location":"acme/shop","operations":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s6-to-tickets-skill/work/.home/smoke-ToTickets-cancelled-2/world/docs/issue-tracker.md"
  ToTickets/GatherContext:sourceUnusable ← {"tracker":{"kind":"github","location":"acme/shop","operations":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s6-to-tickets-skill/work/.home/smoke-ToTickets-cancelled-2/world/docs/issue-tracker.md"
  ToTickets/GatherContext:gathered ← {"tracker":{"kind":"github","location":"acme/shop","operations":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s6-to-tickets-skill/work/.home/smoke-ToTickets-cancelled-2/world/docs/issue-tracker.md"
  ToTickets/AskForSource:reask ← source answered {"reference":"","text":""}
  ToTickets/AskForSource:cancelled ← source declined
  ToTickets/AskForSource:sourceGiven ← source answered {"reference":"x","text":""}
  ToTickets/CheckExplored:alreadyExplored ← {"tracker":{"kind":"github","location":"acme/shop","operations":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s6-to-tickets-skill/work/.home/smoke-ToTickets-cancelled-2/world/docs/issue-tracker.md"
  ToTickets/CheckExplored:notExplored ← {"tracker":{"kind":"github","location":"acme/shop","operations":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s6-to-tickets-skill/work/.home/smoke-ToTickets-cancelled-2/world/docs/issue-tracker.md"
  ToTickets/ExploreCodebase:revise ← {"tracker":{"kind":"github","location":"acme/shop","operations":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s6-to-tickets-skill/work/.home/smoke-ToTickets-cancelled-2/world/docs/issue-tracker.md"
  ToTickets/ExploreCodebase:explored ← {"tracker":{"kind":"github","location":"acme/shop","operations":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s6-to-tickets-skill/work/.home/smoke-ToTickets-cancelled-2/world/docs/issue-tracker.md"
  ToTickets/DraftTickets:revise ← {"tracker":{"kind":"github","location":"acme/shop","operations":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s6-to-tickets-skill/work/.home/smoke-ToTickets-cancelled-2/world/docs/issue-tracker.md"
  ToTickets/DraftTickets:drafted ← {"tracker":{"kind":"github","location":"acme/shop","operations":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s6-to-tickets-skill/work/.home/smoke-ToTickets-cancelled-2/world/docs/issue-tracker.md"
  ToTickets/QuizUser:approved ← quiz answered {"decision":"approve","granularity":"","blockingEdges":"","mergeOrSplit":""}
  ToTickets/QuizUser:cancelled ← quiz declined
  ToTickets/QuizUser:reask ← quiz answered {"decision":"sendBack","granularity":"","blockingEdges":"","mergeOrSplit":""}
  ToTickets/QuizUser:sentBack ← quiz answered {"decision":"sendBack","granularity":"x","blockingEdges":"","mergeOrSplit":""}
  ToTickets/ChooseTracker:realTracker ← {"tracker":{"kind":"github","location":"acme/shop","operations":"$FIXTURES/docs/issue-tracker.md","nativeBlocking":true},"labelVocabulary":["needs-triage","needs-info","ready-for-agent","ready-for-hum
  ToTickets/ChooseTracker:localFiles ← {"tracker":{"kind":"local"},"labelVocabulary":["needs-triage","needs-info","ready-for-agent","ready-for-human","wontfix"],"reference":"12","conversation":"Let us break the gift card issue into tickets
  ToTickets/PublishLocalFiles:filesPublished ← {"tracker":{"kind":"github","location":"acme/shop","operations":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s6-to-tickets-skill/work/.home/smoke-ToTickets-cancelled-2/world/docs/issue-tracker.md"
  ToTickets/PublishLocalFiles:ticketWritten ← {"tracker":{"kind":"github","location":"acme/shop","operations":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s6-to-tickets-skill/work/.home/smoke-ToTickets-cancelled-2/world/docs/issue-tracker.md"
  ToTickets/PublishToTracker:revise ← {"tracker":{"kind":"github","location":"acme/shop","operations":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s6-to-tickets-skill/work/.home/smoke-ToTickets-cancelled-2/world/docs/issue-tracker.md"
  ToTickets/PublishToTracker:issuesPublished ← {"tracker":{"kind":"github","location":"acme/shop","operations":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s6-to-tickets-skill/work/.home/smoke-ToTickets-cancelled-2/world/docs/issue-tracker.md"
  ToTickets/PublishToTracker:ticketRefused ← {"tracker":{"kind":"github","location":"acme/shop","operations":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s6-to-tickets-skill/work/.home/smoke-ToTickets-cancelled-4/world/docs/issue-tracker.md"
  ToTickets/ListPublished:published ← {"tracker":{"kind":"github","location":"acme/shop","operations":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s6-to-tickets-skill/work/.home/smoke-ToTickets-cancelled-2/world/docs/issue-tracker.md"
  ToTickets/ListIncomplete:publishIncomplete ← {"tracker":{"kind":"github","location":"acme/shop","operations":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s6-to-tickets-skill/work/.home/smoke-ToTickets-cancelled-2/world/docs/issue-tracker.md"
smoke: 11 path(s) generated: smoke-ToTickets-published, smoke-ToTickets-setupNeeded, smoke-ToTickets-cancelled, smoke-ToTickets-cancelled-2, smoke-ToTickets-published-2, smoke-ToTickets-cancelled-3, smoke-ToTickets-published-3, smoke-ToTickets-publishIncomplete, smoke-ToTickets-cancelled-4, smoke-ToTickets-published-4, smoke-ToTickets-publishIncomplete-2
  NEEDED      ToTickets: var sourceText (GatherContext → ExploreCodebase, DraftTickets): no path checks it where it is used
  NEEDED      ToTickets: var sourceIssue (GatherContext → PublishToTracker): no path checks it where it is used
  NEEDED      ToTickets: var sourceProblem (GatherContext → AskForSource): no path checks it where it is used
  NEEDED      ToTickets: var reference (AskForSource → GatherContext): no path checks it where it is used
  NEEDED      ToTickets: var conversation (AskForSource → GatherContext): no path checks it where it is used
  NEEDED      ToTickets: var codebaseNotes (ExploreCodebase → DraftTickets): no path checks it where it is used
  NEEDED      ToTickets: var featureSlug (DraftTickets → PublishLocalFiles): no path checks it where it is used
  NEEDED      ToTickets: var tickets (DraftTickets → QuizUser, PublishLocalFiles, PublishToTracker): no path checks it where it is used
  NEEDED      ToTickets: var quizComments (QuizUser → DraftTickets): no path checks it where it is used
  NEEDED      ToTickets: var publishedTickets (ChooseTracker, PublishLocalFiles, PublishToTracker → PublishLocalFiles, ListPublished, ListIncomplete): no path checks it where it is used
  NEEDED      ToTickets: var refusedTicket (PublishToTracker → ListIncomplete): no path checks it where it is used
  NEEDED      ToTickets: var notAttempted (PublishToTracker → ListIncomplete): no path checks it where it is used
PASS       smoke-ToTickets-cancelled-2 (cancelled)
PASS       smoke-ToTickets-cancelled-3 (cancelled)
PASS       smoke-ToTickets-cancelled-4 (cancelled)
PASS       smoke-ToTickets-cancelled (cancelled)
PASS       smoke-ToTickets-publishIncomplete-2 (publishIncomplete)
PASS       smoke-ToTickets-publishIncomplete (publishIncomplete)
PASS       smoke-ToTickets-published-2 (published)
PASS       smoke-ToTickets-published-3 (published)
PASS       smoke-ToTickets-published-4 (published)
PASS       smoke-ToTickets-published (published)
PASS       smoke-ToTickets-setupNeeded (setupNeeded)
mapping: ok
hard: 0
advisory: 0
```

## Sequence

`cli sequence processes`:

```mermaid
%% ToTickets
sequenceDiagram
  participant ToTickets as ToTickets
  participant ToTickets_agent as ToTickets agent
  actor Person
  ToTickets->>ToTickets_agent: GatherContext (source.md, conversation, reference, tracker)
  ToTickets_agent-->>ToTickets: source.md, GatherContext_rounds, sourceIssue, sourceKind, sourceProblem, sourceText
  ToTickets->>Person: AskForSource: asks source
  Person-->>ToTickets: answers source
  ToTickets->>ToTickets_agent: ExploreCodebase (codebase, sourceText)
  ToTickets_agent-->>ToTickets: ExploreCodebase_rounds, codebaseNotes
  ToTickets->>ToTickets_agent: DraftTickets (codebaseNotes, featureSlug, quizComments, sourceText, tickets)
  ToTickets_agent-->>ToTickets: DraftTickets_rounds, featureSlug, tickets
  ToTickets->>Person: QuizUser: asks quiz
  Person-->>ToTickets: answers quiz
  ToTickets->>ToTickets_agent: PublishToTracker (labelInstruction, labelVocabulary, sourceIssue, tickets, tracker)
  ToTickets_agent-->>ToTickets: PublishToTracker_rounds, createdIssues, edges, notAttempted, publishedTickets, refusedTicket
  Note over ToTickets: again: AskForSource —sourceGiven→ GatherContext
  Note over ToTickets: again: ExploreCodebase —explored→ DraftTickets
  Note over ToTickets: again: QuizUser —sentBack→ DraftTickets
  Note over ToTickets: again: PublishToTracker —issuesPublished→ ListPublished
```

## Review

Verdict: `accepted`.

- **design** No path in paths/ takes ExploreCodebase to explored: the shared start parameters give codebaseNotes, and the only covering route through it ends in an agent failure. The state itself works: a temporary path without codebaseNotes passed (published). Fix: Add a hand-written path, such as paths/explore.json, without codebaseNotes, checking ExploreCodebase:explored before DraftTickets. (minor)
- **design** The generated paths check routes and visits but not the values carried between states: the check lists 12 data crossings as NEEDED, so no path asserts the content of the local ticket files, published-tickets.md or publish-incomplete.md. Fix: Add hand-written paths with files checks on the ticket files, published-tickets.md and publish-incomplete.md. (minor)

## Status

verified: the Reviewer accepted the library; final check: 0 hard, 0 advisory finding(s).
