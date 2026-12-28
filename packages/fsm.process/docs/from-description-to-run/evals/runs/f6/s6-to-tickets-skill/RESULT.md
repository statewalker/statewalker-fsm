# RESULT

Verified with stand-ins, no real agent tried: 2 process(es) compiled by the Formalize3 compiler from `model.json` (1693 lines) into 47 files (8288 lines). 21 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: TicketFile, ToTickets
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (TicketFile 1 pairs, 1 covering routes; ToTickets 34 pairs, 12 covering routes; 5 ms)
cases: ok (14 table leaves, 7211 cases, 13 from cases.json; 633 ms)
  paths-needed: 14 crossings, 14 covered, 0 no path checks; keep 2 of 22 paths: quiz-changes-asked-asked-again, real-as-given
  branches: 4 decision branches, 4 taken by a path
PASS       as-given (published)
PASS       cancelled (cancelled)
PASS       check-failed (checkFailed)
PASS       explore-check-failed (published)
PASS       explore-failed (published)
PASS       failed (failed)
PASS       gather-check-failed (sourceNotFound)
PASS       gather-failed (sourceNotFound)
PASS       gather-gathered-arm-1 (published)
PASS       gather-gathered-arm-2 (published)
PASS       gather-revised (published)
PASS       gather-tracker-down (sourceNotFound)
PASS       publish-check-failed (publishStopped)
PASS       publish-failed (publishStopped)
PASS       publish-revised (published)
PASS       publish-stopped (publishStopped)
PASS       published (published)
PASS       quiz-changes-asked-asked-again (published)
PASS       quiz-changes-asked (published)
PASS       setup-missing (setupMissing)
PASS       source-not-found (sourceNotFound)
  unproved  ToTickets: 1 of 34 pair(s) no path's trace takes, each on a covering route: WriteFiles:childFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   ToTickets/WriteFiles: filed → the end published: sent as published
EVENT   ToTickets/Publish: trackerDown → the end publishStopped: sent as publishStopped
EVENT   ToTickets/GatherFailed: gatherFailed → the end sourceNotFound: sent as sourceNotFound
EVENT   ToTickets/GatherCheckFailed: gatherCheckFailed → the end sourceNotFound: sent as sourceNotFound
EVENT   ToTickets/PublishFailed: publishFailed → the end publishStopped: sent as publishStopped
EVENT   ToTickets/PublishCheckFailed: publishCheckFailed → the end publishStopped: sent as publishStopped
```

## Findings

None is open.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `published` | `published` | the shortest route to the end `published` |
| `setup-missing` | `setupMissing` | the shortest route to the end `setupMissing` |
| `source-not-found` | `sourceNotFound` | the shortest route to the end `sourceNotFound` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `publish-stopped` | `publishStopped` | the shortest route to the end `publishStopped` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `quiz-changes-asked` | `published` | `Quiz` sends `changesAsked` back to `Draft` twice, the second round with the same answers |
| `gather-revised` | `published` | the check sends a malformed answer back once: `Gather`, `Explore`, `Draft` |
| `publish-revised` | `published` | the check sends a malformed answer back once: `Publish` |
| `gather-tracker-down` | `sourceNotFound` | `Gather` sends `trackerDown` |
| `gather-check-failed` | `sourceNotFound` | `Gather` sends `checkFailed` |
| `gather-failed` | `sourceNotFound` | `Gather` sends `failed` |
| `explore-check-failed` | `published` | `Explore` sends `checkFailed` |
| `explore-failed` | `published` | `Explore` sends `failed` |
| `publish-check-failed` | `publishStopped` | `Publish` sends `checkFailed` |
| `publish-failed` | `publishStopped` | `Publish` sends `failed` |
| `gather-gathered-arm-1` | `published` | `Gather` sends `gathered` by the arm 1 of its check: `outputs.parentIssue == "none"` |
| `gather-gathered-arm-2` | `published` | `Gather` sends `gathered` by the arm 2 of its check: `trim(params.reference) != ""` |
| `as-given` | `published` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `quiz-changes-asked-asked-again` | `published` | `Quiz` sends `changesAsked` back to `Draft` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `Quiz` (speculative) |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `setup-missing` | When the tracker or the triage labels were not provided, does the run stop, or go on and only skip publishing? | Stop at once and tell the user which setup to run. The text says "The issue tracker and triage label vocabulary should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`". It states this as a precondition before the process but does not literally say to stop. Stopping is chosen because the tracker setup determines how the tickets are published, so it should be in place before the user spends time on the quiz. | fact | Setup's setupMissing branch sets notice and goes to the end setupMissing, before any other step. |
| `reference-unreadable` | What happens when the reference the user passed cannot be fetched, or there is nothing to break down? | Stop and tell the user what was looked for and why there is nothing to work from. The text is silent on failure, so this is practice: when the user passed a reference, do not silently fall back to the conversation and break down something other than what they pointed at. | fact | Gather's outcome sourceNotFound (brief and notice) and the end sourceNotFound; the brief forbids falling back to the conversation. |
| `never-approved` | What happens when the user leaves the quiz without approving? | The run ends cancelled and nothing is published. The text says "Iterate until the user approves the breakdown" and "Publish the approved tickets", so nothing unapproved is published, and it asks for no draft file. | fact | Quiz's declined answer goes to the end cancelled, which has no outputs; only approved leads to publishing. |
| `publishing-stops` | What happens when the tracker refuses or stops answering with some tickets already published? | Stop, keep what was created, and tell the user which tickets were published (with their identifiers), which are missing, and any blocking links not yet set. This is practice, not text: do not close or delete created tickets, or write the rest somewhere else, without the user asking. Publishing blockers first means the tickets already created do not depend on missing ones. | fact | Publish's outcome trackerDown (its check wants Published, Missing and Links not set, with every ticket named), its failures, and the end publishStopped. |

## Outside systems and their fakes

- tracker: The configured issue tracker, reached as trackerDoc says. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- codebase: The project's repository: its code, domain glossary and ADRs. Fake: a git repository in `fixtures/shop`, made by `fixtures/setup.sh`; agents reach it through the start parameter `codebase`.

## Departures (what the model cannot express)

- The local ticket files are written under .scratch/<feature-slug>/issues/ of the run's shared data, not of the repository: One file per ticket is written by code in a child process, and a child hands files back only through the shared data; the paths below that folder are the source's. (source: "write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md`")
- The local files are written at the same time, not blockers first: Their numbers, fixed in dependency order before the writing, carry the order; no file needs another to exist. (source: "numbered from `01` in dependency order (blockers first)")
- When the publishing agent itself fails, or never returns an accepted record, notice names the tickets to look for on the tracker, not which are published: Only the agent sees the tracker: without its accepted answer, code has no identifiers to give. When the tracker is what stops, the agent does list published, missing and unlinked tickets. (source: "publish one issue per ticket in dependency order (blockers first)")

## Assumptions and ambiguities

- An exploration made earlier is handed in as codebaseNotes; the Explore step then only completes it: A run does not share the conversation's memory, and the search for prefactoring is asked in any case. (source: "If you have not already explored the codebase")
- When the exploration fails, the tickets are drafted from the context alone: The source calls the exploration optional. (source: "Explore the codebase (optional)")
- Another triage label the user wants is given in triageLabel at the start; local files show it as their Status: The source allows another instruction without saying when it is given. (source: "Apply the `ready-for-agent` triage label unless instructed otherwise")
- Linking a ticket as a sub-issue does not count as modifying the parent: The source asks for both the sub-issue link and an untouched parent. (source: "Do NOT close or modify any parent issue")

## Out of scope

- Working the frontier, top to bottom for a linear chain: It is how the published tickets are worked afterwards; this process ends when they are published. The blocking edges it needs are in each ticket. (source: "Work the **frontier**: any ticket whose blockers are all done")
- The skill's front matter (name, disable-model-invocation): It configures the source's own runtime. (source: "disable-model-invocation: true")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `ToTickets/Gather` | ticket writer | normal | medium | `gathered`, `sourceNotFound`, `trackerDown` |
| `ToTickets/Explore` | ticket writer | normal | medium | `explored` |
| `ToTickets/Draft` | ticket writer | big | high | `drafted` |
| `ToTickets/Publish` | ticket writer | normal | medium | `published`, `trackerDown` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1693 lines of JSON; 2 process(es), 14 leaves (4 agent), 17 states with composites;
- library: 47 generated files, 8288 lines; 21 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% ToTickets
sequenceDiagram
  participant ToTickets as ToTickets
  participant ToTickets_agent as ToTickets agent
  actor role_user as user
  participant TicketFile as TicketFile
  participant Shared as Run's shared data
  ToTickets->>ToTickets_agent: Gather (context.md, codebase, reference, request, sentGather, trackerDoc)
  ToTickets_agent-->>ToTickets: context.md, Gather_rounds, notice, parentIssue, sentGather
  ToTickets->>ToTickets_agent: Explore (codebase.md, context.md, codebase, codebaseNotes, sentExplore)
  ToTickets_agent-->>ToTickets: codebase.md, Explore_rounds, sentExplore
  Note over ToTickets: Breakdown
  ToTickets->>ToTickets_agent: Draft (codebase.md, context.md, feedback, tickets)
  ToTickets_agent-->>ToTickets: Draft_rounds, featureSlug, tickets
  ToTickets->>role_user: Quiz: asks quiz
  role_user-->>ToTickets: answers quiz
  Note over ToTickets: again: Quiz —changesAsked→ Draft
  loop each item of vars.tickets
    ToTickets->>+TicketFile: WriteFiles spawns TicketFile (number, title, delivers, blockers, criteria, snippet, featureSlug, status)
      TicketFile->>Shared: WriteTicket writes .scratch/*/issues/*-*.md
    TicketFile-->>-ToTickets: written (WriteFiles joins)
  end
  ToTickets->>ToTickets_agent: Publish (parentIssue, tickets, trackerDoc, triageLabel, triageLabels)
  ToTickets_agent-->>ToTickets: Publish_rounds, notice, published
  Note over ToTickets: again: Explore —checkFailed→ Breakdown
  Note over ToTickets: again: Explore —failed→ Breakdown
```

