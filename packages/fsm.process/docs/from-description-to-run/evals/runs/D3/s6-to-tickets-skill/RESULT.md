# RESULT

Verified: 2 process(es) compiled by the D compiler from `model.json` (1154 lines) into 45 files (5648 lines). 20 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: TicketFile, ToTickets
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (TicketFile 1 pairs, 1 covering routes; ToTickets 34 pairs, 12 covering routes; 7 ms)
cases: ok (14 table leaves, 3087 cases, 15 from cases.json; 194 ms)
  paths-needed: 10 crossings, 6 covered, 4 no path checks; keep 3 of 21 paths: draft-revised, quiz-changes-asked-2, real-published
  NEEDED      ToTickets: parameter ticket of TicketFile (PublishFiles → TicketFile/WriteTicket): no path checks it where it is used
  NEEDED      ToTickets: parameter blockers of TicketFile (PublishFiles → TicketFile/WriteTicket): no path checks it where it is used
  NEEDED      ToTickets: parameter featureSlug of TicketFile (PublishFiles → TicketFile/WriteTicket): no path checks it where it is used
  NEEDED      ToTickets: parameter status of TicketFile (PublishFiles → TicketFile/WriteTicket): no path checks it where it is used
PASS       cancelled (cancelled)
PASS       check-failed (checkFailed)
PASS       draft-revised-2 (published)
PASS       draft-revised (published)
PASS       exploration-needed-explored-2 (published)
PASS       exploration-needed-explored (published)
PASS       explore-revised-2 (published)
PASS       explore-revised (published)
PASS       failed (failed)
PASS       fetch-revised-2 (published)
PASS       fetch-revised (published)
PASS       publish-issues-revised (published)
PASS       published-2 (published)
PASS       published (published)
PASS       quiz-changes-asked-2 (published)
PASS       quiz-changes-asked (published)
PASS       reference-given-no-reference-2 (published)
PASS       reference-given-no-reference (published)
PASS       reference-unreadable (referenceUnreadable)
PASS       setup-needed (setupNeeded)
  unproved  ToTickets: 8 of 34 pair(s) no path's trace takes, each on a covering route: Explore:failed, Draft:failed, Quiz:reask, Explore:checkFailed, Draft:checkFailed, PublishFiles:childFailed, PublishIssues:failed, PublishIssues:checkFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   ToTickets/TellSetup: setupTold → the end setupNeeded: sent as setupNeeded
EVENT   ToTickets/Fetch: unreadable → the end referenceUnreadable: sent as referenceUnreadable
EVENT   ToTickets/Quiz: abandoned → the end cancelled: sent as cancelled
EVENT   ToTickets/PublishFiles: filesWritten → the end published: sent as published
EVENT   ToTickets/PublishIssues: issuesCreated → the end published: sent as published
```

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `published` | `published` | the shortest route to the end `published` |
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `reference-unreadable` | `referenceUnreadable` | the shortest route to the end `referenceUnreadable` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `quiz-changes-asked` | `published` | `Quiz` sends `changesAsked` back to `Draft` twice, the second round with the same answers |
| `fetch-revised` | `published` | `Fetch`'s check sends a malformed answer back once |
| `explore-revised` | `published` | `Explore`'s check sends a malformed answer back once |
| `draft-revised` | `published` | `Draft`'s check sends a malformed answer back once |
| `publish-issues-revised` | `published` | `PublishIssues`'s check sends a malformed answer back once |
| `reference-given-no-reference` | `published` | `ReferenceGiven` sends `noReference` |
| `exploration-needed-explored` | `published` | `ExplorationNeeded` sends `explored` |
| `published-2` | `published` | the shortest route to the end `published` |
| `quiz-changes-asked-2` | `published` | `Quiz` sends `changesAsked` back to `Draft` twice, the second round with the same answers |
| `fetch-revised-2` | `published` | `Fetch`'s check sends a malformed answer back once |
| `explore-revised-2` | `published` | `Explore`'s check sends a malformed answer back once |
| `draft-revised-2` | `published` | `Draft`'s check sends a malformed answer back once |
| `reference-given-no-reference-2` | `published` | `ReferenceGiven` sends `noReference` |
| `exploration-needed-explored-2` | `published` | `ExplorationNeeded` sends `explored` |

Notes:
- no route through PublishFiles's join: TicketFile's own routes go untested

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `referenceUnreadable` | What happens when the reference the user passed (path, issue number or URL) cannot be fetched? | Stop and say where it looked. This is practice, not text: the text says to "fetch it and read its full body and comments" but not what to do on failure. A breakdown built without the source the user named could be of the wrong work, and the user can rerun with a corrected reference. | fact | ToTickets/Fetch: its outcome unreadable goes to the end referenceUnreadable, with fetchNote saying where it looked |
| `breakdownAbandoned` | What happens when the user drops the breakdown instead of approving it or asking for changes? | Stop, publishing nothing. The text settles that nothing is published: "Iterate until the user approves the breakdown" and "Publish the approved tickets". It asks for no saved draft, so none is needed. | fact | ToTickets/Quiz: the declined answer goes to the end cancelled; nothing is published |

## Outside systems and their fakes

- tracker: The configured issue tracker. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- codebase: The project's repository, with its glossary and ADRs. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `repository`.

## Departures (what the model cannot express)

- Local ticket files are written under .scratch/ in the run's shared data, not in the repository itself: Files made only of data are composed by code, which writes in the run's own folders. (source: "write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md`")
- Local files are written at the same time; their numbers carry the dependency order: No file needs another to exist first: the numbers are fixed in the approved breakdown. (source: "numbered from `01` in dependency order (blockers first)")

## Assumptions and ambiguities

- The tracker's configuration, its operations and any earlier exploration notes come in as start parameters: The source takes them from the conversation, which a run does not have. (source: "should have been provided to you")

## Out of scope

- Working the frontier of published tickets: It is how the tickets are implemented after this process ends. (source: "Work the **frontier**: any ticket whose blockers are all done.")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `ToTickets/Fetch` | ticket writer | small | low | `fetched`, `unreadable` |
| `ToTickets/Explore` | ticket writer | normal | medium | `surveyed` |
| `ToTickets/Draft` | ticket writer | big | high | `drafted` |
| `ToTickets/PublishIssues` | ticket writer | normal | medium | `issuesCreated` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1154 lines of JSON; 2 process(es), 14 leaves (4 agent), 16 states with composites;
- library: 45 generated files, 5648 lines; 20 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% ToTickets
sequenceDiagram
  participant ToTickets as ToTickets
  participant ToTickets_agent as ToTickets agent
  actor Person
  participant TicketFile as TicketFile
  participant Shared as Run's shared data
  ToTickets->>ToTickets_agent: Fetch (source.md)
  ToTickets_agent-->>ToTickets: source.md, Fetch_rounds, fetchNote, sourceIssue
  ToTickets->>ToTickets_agent: Explore (codebase.md, source.md)
  ToTickets_agent-->>ToTickets: codebase.md, Explore_rounds
  ToTickets->>ToTickets_agent: Draft (codebase.md, source.md, feedback, tickets)
  ToTickets_agent-->>ToTickets: Draft_rounds, featureSlug, tickets
  ToTickets->>Person: Quiz: asks quiz
  Person-->>ToTickets: answers quiz
  loop each item of vars.tickets
    ToTickets->>+TicketFile: PublishFiles spawns TicketFile (ticket, blockers, featureSlug, status)
      TicketFile->>Shared: WriteTicket writes .scratch/*/issues/*-*.md
    TicketFile-->>-ToTickets: written (PublishFiles joins)
  end
  ToTickets->>ToTickets_agent: PublishIssues (sourceIssue, tickets)
  ToTickets_agent-->>ToTickets: PublishIssues_rounds, issues
  Note over ToTickets: again: TakeConversation —conversationTaken→ ExplorationNeeded
  Note over ToTickets: again: TakeNotes —notesTaken→ Draft
  Note over ToTickets: again: Quiz —changesAsked→ Draft
```

