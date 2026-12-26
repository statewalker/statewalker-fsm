# RESULT: to-tickets

## Processes

One process, `ToTickets`, spawning none. It breaks a plan, spec or conversation into tracer-bullet tickets with their blocking edges, and publishes them once the user approves the breakdown. Every state's events are a CEL table in the chart.

| state | what it does |
| --- | --- |
| `CheckSetup`, `TellSetup` | are the tracker and label vocabulary given; if not, tell the user to run `/setup-matt-pocock-skills` |
| `GatherContext` (agent) | the conversation and the reference's full body and comments, into `context.md` |
| `CheckExplored`, `ExploreCodebase` (agent) | explore the codebase into `codebase.md`, unless notes were given |
| `DraftSlices` (agent) | the tickets, or a redraft from the user's feedback |
| `QuizUser` | show `breakdown.md`; the user approves, asks for changes or drops it |
| `ChooseTracker` | local files, or a real tracker |
| `WriteLocalTickets`, `PublishIssues` (agents) | publish, blockers first, and return a record |
| `TakeStock` (agent) | read back what is out when publishing broke off without a usable record |
| `TellIncomplete` | tell the user what was and was not published (`publication.md`) |

Ends: `published`, `setupNeeded`, `sourceUnavailable`, `cancelled`, `failed`, `timedOut`.

## Owner answers

| id | answer | honoured by |
| --- | --- | --- |
| q1 | Dropping the breakdown, at any round, ends the run `cancelled`; nothing is published, the last breakdown is kept; rounds have no limit | `QuizUser`: declining the form gives `cancelled`; `breakdown.md` stays; `changesAsked` to `DraftSlices` has no bound |
| q2 | An unreadable reference, even beside a conversation, or neither given, ends the run `sourceUnavailable`, naming the reason; the conversation alone is enough | `GatherContext`: its prompt, and the rules of `gathered` (needs a conversation or a reference) and `sourceUnavailable` (needs `unavailableReason`) |
| q3 | Publishing that stops partway ends `failed`; what is out stays; the user is told which tickets were published and which were not | `publishingStopped`, `TakeStock` and `TellIncomplete`, which shows only a record that passed its check (`confirmedPublication`), else "Not confirmed"; the prompts forbid closing or deleting |
| q4 | The run ends once the tickets are published; "Work the frontier" is for whoever implements them | end `published`; no state implements tickets |

q2 and q3 are assumptions the owner accepted: the source is silent there.

## Ambiguities and decisions

- **Sub-issue against untouched parent**: "make each ticket its sub-issue" and "Do NOT close or modify any parent issue". The link is made; nothing else of the parent changes.
- **"Blocked by" on a tracker**: native links and no section, or the section where the tracker has no native links; never both. `tracker.nativeBlocking` says which, else the tracker doc.
- **"unless instructed otherwise"**: the parameter `labelInstruction`, for a real tracker only; the local template fixes its status.
- **"Explore the codebase (optional)"**: skipped only when `codebaseNotes` is given.
- **Setup partly provided**: either the tracker or the labels missing counts as not provided, for local files too; so does a real tracker without its project.
- **Expand–contract with an integration branch**: contract is still blocked by every migrate batch; the integrate ticket is blocked by every batch and comes last.
- **Usable edges**: a ticket is blocked only by lower-numbered ones, so no edge is missing or circular.
- **What the quiz shows**: title, blockers and what the ticket delivers, as the source lists; acceptance criteria are not shown.
- **"approve" together with a requested change**: asked again, neither published nor dropped silently.
- **Role name**: the source says only "you"; "ticket writer" is assumed.
- **Limits**: one hour per agent state; three calls for gathering, exploring and drafting, two for publishing and reading back. All assumed.

Out of scope: running the setup skill, implementing the tickets, and the front matter's runtime settings.

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| codebase, with glossary, ADR and tracker doc | `repository` | `fixtures/repos/shop`, made a git repository by `fixtures/setup.sh` |
| the reference | `reference` | issue `#12` of the fake tracker, or `docs/specs/wishlist.md` in the shop; no fake for another URL |
| real issue tracker | `tracker`, `triageLabels` | `fixtures/bin/gh`: GitHub only; state, call log and a refusal switch in `fixtures/.server/`. Linear and others have no fake |
| local files `.scratch/<feature-slug>/issues/` | `repository` | written in the shop's folder |

The scripted stand-ins call no fake: they return rows of `scripted/standins.json`.

## Departures

- **"every layer"** is not checkable by a table: a slice must name at least two layers, tests counting as one. The user judges the rest at the quiz.
- **"Do NOT close or modify any parent issue"**, the templates' text, "avoid specific file paths or code snippets" and the glossary wording rest on the prompts. The fake tracker's log records closes and edits, but no check reads it.
- **The publishing record is the agent's account**: the tables check its consistency (one entry per ticket, distinct locations, blockers first, label, edges, sub-issue), not the tracker itself.
- **`TakeStock`** is a state the source does not name; it serves q3 when publishing fails or runs out of time.

## Findings left

- **`smoke-ToTickets-setupNeeded` NOT ENDED** (contested): all generated paths share one set of start parameters, which holds a configured tracker, so `CheckSetup` rightly goes on. The Reviewer agreed and ran the route by hand to `setupNeeded`.
- **No smoke path of the library runs `TakeStock` or `TellIncomplete`** (minor, open): only one path per end is generated, by the shortest route. The Reviewer ran these routes on a copy, and each ended as intended.
- **Two layers per slice**, and **approve with a change request** (minor in the last review, already addressed): the drafting prompt counts tests as a layer, and `QuizUser` asks again, with a case in `processes/cases.json`. A slice naming a single layer is still sent back.

## Untested

- No real agent has run: the quality of the gathered context, the exploration, the slices and the ticket texts is unknown, as is how well the prompts lead to the records the tables expect.
- No real tracker was used, and the fake `gh` was tried by hand only (view, create, sub-issue, list, refusing a call without `-R`); its blocked-by link and refusal switch were not.
- Not run by the library's own smoke paths: `TellSetup`, `ExploreCodebase`, `WriteLocalTickets`, `TakeStock`, `TellIncomplete`, and a redraft after feedback. Their rules are proved by cases.
- The time limits, and the ends `failed` and `timedOut`, have no smoke path.

## Check (alternative C)

`tools/check-c.sh` on the final work folder: hard findings send work back without review; advisory ones went to the Reviewer.

```
validate --strict: 0 error(s), 0 warning(s)
build: ok
routes: ok (ToTickets 45 pairs, 16 covering routes)
cases: ok (12 table leaves, 8735 cases, 26 from cases.json)
paths-needed: 9 crossings, 9 no path checks
dataflow: ok (24 required reads checked on every route)
smoke: 4 path(s) generated: smoke-ToTickets-published, smoke-ToTickets-setupNeeded, smoke-ToTickets-sourceUnavailable, smoke-ToTickets-cancelled
  NEEDED      ToTickets: var sourceIssue (GatherContext → PublishIssues, TakeStock): no path checks it where it is used
  NEEDED      ToTickets: var featureSlug (DraftSlices → QuizUser, WriteLocalTickets, TakeStock): no path checks it where it is used
  NEEDED      ToTickets: var tickets (DraftSlices → QuizUser, WriteLocalTickets, PublishIssues, TakeStock, TellIncomplete): no path checks it where it is used
  NEEDED      ToTickets: var feedback (QuizUser → DraftSlices): no path checks it where it is used
  NEEDED      ToTickets: var confirmedPublication (WriteLocalTickets, PublishIssues, TakeStock → TellIncomplete): no path checks it where it is used
  NEEDED      ToTickets: var confirmedReason (WriteLocalTickets, PublishIssues → TellIncomplete): no path checks it where it is used
  NEEDED      ToTickets: var publication (WriteLocalTickets, PublishIssues, TakeStock → TakeStock): no path checks it where it is used
  NEEDED      ToTickets: file context.md (GatherContext → ExploreCodebase, DraftSlices): no path checks it where it is used
  NEEDED      ToTickets: file codebase.md (ExploreCodebase → DraftSlices): no path checks it where it is used
PASS       smoke-ToTickets-cancelled (cancelled)
PASS       smoke-ToTickets-published (published)
NOT ENDED  smoke-ToTickets-setupNeeded (expected setupNeeded; waits on nothing: ToTickets/QuizUser)
PASS       smoke-ToTickets-sourceUnavailable (sourceUnavailable)
mapping: ok
hard: 0
advisory: 1
  smoke: NOT ENDED  smoke-ToTickets-setupNeeded (expected setupNeeded; waits on nothing: ToTickets/QuizUser) (logs/check/smoke-ToTickets-setupNeeded.txt)
```

## Sequence

`cli sequence processes`:

```mermaid
%% ToTickets
sequenceDiagram
  participant ToTickets as ToTickets
  participant ToTickets_agent as ToTickets agent
  actor Person
  ToTickets->>ToTickets_agent: GatherContext (context.md, conversation, reference, repository, tracker)
  ToTickets_agent-->>ToTickets: context.md, GatherContext_rounds, sourceIssue, unavailableReason
  ToTickets->>Person: TellSetup: asks notice
  Person-->>ToTickets: answers notice
  ToTickets->>ToTickets_agent: DraftSlices (context.md, codebaseNotes, feedback, repository, tickets)
  ToTickets_agent-->>ToTickets: DraftSlices_rounds, featureSlug, tickets
  ToTickets->>ToTickets_agent: ExploreCodebase (codebase.md, context.md, repository)
  ToTickets_agent-->>ToTickets: codebase.md, ExploreCodebase_rounds
  ToTickets->>Person: QuizUser: asks quiz
  Person-->>ToTickets: answers quiz
  ToTickets->>ToTickets_agent: WriteLocalTickets (featureSlug, publication, repository, tickets)
  ToTickets_agent-->>ToTickets: WriteLocalTickets_rounds, confirmedPublication, confirmedReason, publication, stopReason
  ToTickets->>ToTickets_agent: PublishIssues (labelInstruction, publication, repository, sourceIssue, tickets, tracker, triageLabels)
  ToTickets_agent-->>ToTickets: PublishIssues_rounds, confirmedPublication, confirmedReason, publication, stopReason
  ToTickets->>Person: TellIncomplete: asks notice
  Person-->>ToTickets: answers notice
  ToTickets->>ToTickets_agent: TakeStock (featureSlug, labelInstruction, publication, repository, sourceIssue, tickets, tracker, triageLabels)
  ToTickets_agent-->>ToTickets: TakeStock_rounds, confirmedPublication, found, publication, stock
  Note over ToTickets: again: ExploreCodebase —explored→ DraftSlices
  Note over ToTickets: again: QuizUser —changesAsked→ DraftSlices
  Note over ToTickets: again: WriteLocalTickets —failed→ TakeStock
  Note over ToTickets: again: WriteLocalTickets —timedOut→ TakeStock
  Note over ToTickets: again: PublishIssues —publishingStopped→ TellIncomplete
  Note over ToTickets: again: PublishIssues —recordUnusable→ TakeStock
  Note over ToTickets: again: PublishIssues —failed→ TakeStock
  Note over ToTickets: again: PublishIssues —timedOut→ TakeStock
  Note over ToTickets: again: TakeStock —foundIncomplete→ TellIncomplete
  Note over ToTickets: again: TakeStock —recordUnusable→ TellIncomplete
  Note over ToTickets: again: TakeStock —failed→ TellIncomplete
  Note over ToTickets: again: TakeStock —timedOut→ TellIncomplete
```

## Review

Verdict: `accepted`.

- **design** Contested smoke-ToTickets-setupNeeded NOT ENDED: the reason is fair. The generated paths share the one `_params` set in cases.json, so CheckSetup correctly answers `configured`. A hand path without tracker and triageLabels, run on a copy of the current library, ended `setupNeeded`. Fix: None needed. (minor)
- **design** The library's own smoke paths do not run the routes after publishing breaks off (TakeStock, TellIncomplete). The Reviewer ran them on a copy with altered stand-in rows: a rejected record then `allFound` ended `published`; `someMissing`, no output and a failed call each ended `failed` with a truthful publication.md; a partial local publish ended `failed`. Fix: None needed; optionally add such a path to the library. (minor)
- **design** DraftSlices' `drafted` rule requires at least two `layers` on every `slice`. A project with only one layer could be revised three times and end `failed`. Fix: Optionally tell the prompt to count tests as a layer. (minor)
- **design** QuizUser: `approve` sent together with a change request (for example granularity 'too fine') publishes and drops the request without saying so. Fix: Optionally re-ask when `approve` comes with a requested change. (minor)

## Status

verified: the Reviewer accepted the library; final check: 0 hard, 1 advisory finding(s).
