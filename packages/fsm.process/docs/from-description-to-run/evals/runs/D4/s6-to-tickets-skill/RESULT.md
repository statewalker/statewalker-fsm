# RESULT

Verified: 2 process(es) compiled by the D compiler from `model.json` (1102 lines) into 38 files (4609 lines). 13 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: TicketFile, ToTickets
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/ToTickets/process.fsm.json: Setup.setupMissing "The decision read no tracker or no triage labels." joins two facts ("or"): one event per fact, or the fact they share (chart.md, An event is one fact)
routes: ok (TicketFile 1 pairs, 1 covering routes; ToTickets 33 pairs, 13 covering routes; 4 ms)
cases: ok (12 table leaves, 3409 cases, 16 from cases.json; 210 ms)
  paths-needed: 11 crossings, 4 covered, 7 no path checks; keep 4 of 14 paths: explore-revised, quiz-changes-asked, real-published, tracker-local-files
  NEEDED      ToTickets: var sourceText (Fetch → Explore): no path checks it where it is used
  NEEDED      ToTickets: parameter number of TicketFile (WriteTickets → TicketFile/WriteFile): no path checks it where it is used
  NEEDED      ToTickets: parameter title of TicketFile (WriteTickets → TicketFile/WriteFile): no path checks it where it is used
  NEEDED      ToTickets: parameter delivers of TicketFile (WriteTickets → TicketFile/WriteFile): no path checks it where it is used
  NEEDED      ToTickets: parameter criteria of TicketFile (WriteTickets → TicketFile/WriteFile): no path checks it where it is used
  NEEDED      ToTickets: parameter blockers of TicketFile (WriteTickets → TicketFile/WriteFile): no path checks it where it is used
  NEEDED      ToTickets: parameter featureSlug of TicketFile (WriteTickets → TicketFile/WriteFile): no path checks it where it is used
PASS       cancelled (cancelled)
PASS       check-failed (checkFailed)
PASS       draft-revised (published)
PASS       explore-revised (published)
PASS       failed (failed)
PASS       fetch-document-fetched (published)
PASS       fetch-revised (published)
PASS       not-configured (notConfigured)
PASS       publish-issues-revised (published)
PASS       published (published)
PASS       quiz-changes-asked (published)
PASS       reference-not-found (referenceNotFound)
PASS       tracker-local-files (published)
  unproved  ToTickets: 8 of 33 pair(s) no path's trace takes, each on a covering route: Explore:failed, Draft:failed, Quiz:reask, Explore:checkFailed, Draft:checkFailed, PublishIssues:failed, WriteTickets:childFailed, PublishIssues:checkFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
PHASE   ToTickets/Breakdown: dissolved into its parent: it shares 1 cell(s) inside while 4 cross it (a composite groups states that share cells)
```

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `published` | `published` | the shortest route to the end `published` |
| `not-configured` | `notConfigured` | the shortest route to the end `notConfigured` |
| `reference-not-found` | `referenceNotFound` | the shortest route to the end `referenceNotFound` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `quiz-changes-asked` | `published` | `Quiz` sends `changesAsked` back to `Draft` twice, the second round with the same answers |
| `fetch-revised` | `published` | `Fetch`'s check sends a malformed answer back once |
| `explore-revised` | `published` | `Explore`'s check sends a malformed answer back once |
| `draft-revised` | `published` | `Draft`'s check sends a malformed answer back once |
| `publish-issues-revised` | `published` | `PublishIssues`'s check sends a malformed answer back once |
| `fetch-document-fetched` | `published` | `Fetch` sends `documentFetched` |
| `tracker-local-files` | `published` | `Tracker` sends `localFiles` |

Notes:
- no route through WriteTickets's join: TicketFile's own routes go untested

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `reference-not-found` | When nothing is found at the reference the user passed, what happens? | Stop and say where it was looked for. The text only says to "fetch it and read its full body and comments" and does not cover a failed fetch, so this is practice, not text: the user named a specific source, and breaking down the conversation alone could produce and publish tickets for the wrong or incomplete work. The user can then correct the reference and run it again. | fact | ToTickets/Fetch: the outcome referenceNotFound requires fetchNote (a result of the run) and leads to the end referenceNotFound |

## Outside systems and their fakes

- tracker: The configured issue tracker (GitHub, through its gh command). Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- codebase: The project's repository, with its glossary, ADRs and tracker doc. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `repository`.

## Departures (what the model cannot express)

- Local ticket files are written under .scratch/ in the run's shared data, not in the repository: A write step reaches only the run's own files. (source: ".scratch/<feature-slug>/issues/<NN>-<slug>.md")

## Assumptions and ambiguities

- A user who declines the quiz cancels the run and nothing is published: The source only says to iterate until approval; neither other stop fits. (source: "Iterate until the user approves the breakdown.")
- A run without a tracker or triage labels stops after telling the user to run the setup: Publishing needs both. (source: "If not, tell the user to run `/setup-matt-pocock-skills`.")

## Out of scope

- Working the tickets by their frontier: It tells whoever implements the tickets the order to take them in, after this process has published them. (source: "Work the **frontier**: any ticket whose blockers are all done.")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `ToTickets/Fetch` | planner | small | low | `issueFetched`, `documentFetched`, `referenceNotFound` |
| `ToTickets/Explore` | planner | normal | medium | `explored` |
| `ToTickets/Draft` | planner | big | high | `drafted` |
| `ToTickets/PublishIssues` | planner | normal | medium | `published` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1102 lines of JSON; 2 process(es), 12 leaves (4 agent), 14 states with composites;
- library: 38 generated files, 4609 lines; 13 generated paths.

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
  ToTickets->>ToTickets_agent: Fetch (reference, repository)
  ToTickets_agent-->>ToTickets: Fetch_rounds, fetchNote, sourceIssue, sourceText
  ToTickets->>ToTickets_agent: Explore (conversation, repository, sourceText)
  ToTickets_agent-->>ToTickets: Explore_rounds, codeNotes
  ToTickets->>ToTickets_agent: Draft (codeNotes, conversation, feedback, repository, sourceText, tickets)
  ToTickets_agent-->>ToTickets: Draft_rounds, featureSlug, tickets
  ToTickets->>Person: Quiz: asks quiz
  Person-->>ToTickets: answers quiz
  ToTickets->>ToTickets_agent: PublishIssues (readyLabel, repository, sourceIssue, tickets, triageLabels)
  ToTickets_agent-->>ToTickets: PublishIssues_rounds, issues
  loop each item of vars.tickets
    ToTickets->>+TicketFile: WriteTickets spawns TicketFile (number, title, delivers, criteria, blockers, featureSlug)
      TicketFile->>Shared: WriteFile writes .scratch/*/issues/*-*.md
    TicketFile-->>-ToTickets: written (WriteTickets joins)
  end
  Note over ToTickets: again: Fetch —issueFetched→ Explored
  Note over ToTickets: again: Fetch —documentFetched→ Explored
  Note over ToTickets: again: Explore —explored→ Draft
  Note over ToTickets: again: Quiz —changesAsked→ Draft
```

