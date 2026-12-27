# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (1606 lines) into 48 files (6988 lines). 19 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: ToTickets
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (ToTickets 41 pairs, 18 covering routes; 6 ms)
cases: ok (12 table leaves, 3692 cases, 20 from cases.json; 417 ms)
  unreached ToTickets/ReportPublished: rule 2 (publishStopped) holds only where an earlier rule holds first in 94 cases
  paths-needed: 8 crossings, 8 covered, 0 no path checks; keep 2 of 20 paths: publish-files-check-failed, real-as-given
  branches: 8 decision branches, 8 taken by a path
PASS       as-given (published)
PASS       cancelled (cancelled)
PASS       check-failed (checkFailed)
PASS       explore-codebase-unreadable (published)
PASS       explore-revised (published)
PASS       failed (failed)
PASS       fetch-revised (published)
PASS       publish-files-check-failed (publishStopped)
PASS       publish-files-failed (publishStopped)
PASS       publish-files-revised (published)
PASS       publish-issues-failed (publishStopped)
PASS       publish-stopped (publishStopped)
PASS       published (published)
PASS       quiz-changes-asked-asked-again (published)
PASS       quiz-changes-asked (published)
PASS       report-published-revised (publishStopped)
PASS       source-not-found (sourceNotFound)
PASS       tracker-down (trackerDown)
PASS       tracker-not-configured (trackerNotConfigured)
  unproved  ToTickets: 6 of 41 pair(s) no path's trace takes, each on a covering route: Explore:failed, Breakdown/Draft:failed, Explore:checkFailed, Breakdown/Draft:checkFailed, ReportPublished:failed, ReportPublished:checkFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   ToTickets/PublishIssues: trackerDown → the end publishStopped: sent as publishStopped
EVENT   ToTickets/ReportPublished: reported → the end publishStopped: sent as publishStopped
EVENT   ToTickets/ReportPublished: trackerDown → the end publishStopped: sent as publishStopped
```

## Findings

- owner `agent-failure:ToTickets.steps[Fetch,Explore,Draft,ReportPublished].next.failed`: when an agent step of ToTickets fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? Fetch (after acting on tracker); Explore (after acting on codebase); Draft; ReportPublished (after acting on tracker)

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `published` | `published` | the shortest route to the end `published` |
| `tracker-not-configured` | `trackerNotConfigured` | the shortest route to the end `trackerNotConfigured` |
| `source-not-found` | `sourceNotFound` | the shortest route to the end `sourceNotFound` |
| `tracker-down` | `trackerDown` | the shortest route to the end `trackerDown` |
| `publish-stopped` | `publishStopped` | the shortest route to the end `publishStopped` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `quiz-changes-asked` | `published` | `Quiz` sends `changesAsked` back to `Draft` twice, the second round with the same answers |
| `fetch-revised` | `published` | the check sends a malformed answer back once: `Fetch`, `Draft`, `PublishIssues` |
| `explore-revised` | `published` | the check sends a malformed answer back once: `Explore` |
| `publish-files-revised` | `published` | the check sends a malformed answer back once: `PublishFiles` |
| `report-published-revised` | `publishStopped` | the check sends a malformed answer back once: `PublishIssues`, `ReportPublished` |
| `explore-codebase-unreadable` | `published` | `Explore` sends `codebaseUnreadable` |
| `publish-issues-failed` | `publishStopped` | `PublishIssues` sends `failed` |
| `publish-files-check-failed` | `publishStopped` | `PublishFiles` sends `checkFailed` |
| `publish-files-failed` | `publishStopped` | `PublishFiles` sends `failed` |
| `as-given` | `published` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `quiz-changes-asked-asked-again` | `published` | `Quiz` sends `changesAsked` back to `Draft` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `Quiz` (speculative) |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `noTracker` | When no tracker was provided, does the run stop once the user is told to run /setup-matt-pocock-skills, or does it still draft the tickets? | Stop at once: tell the user to run /setup-matt-pocock-skills. The text does not say to stop, but the tracker and label vocabulary are preconditions for the run, and falling back to local files would pick a tracker the user never configured. | assume | Setup → TellSetup → end trackerNotConfigured, as built. |
| `agent-failure:ToTickets.steps[Fetch,Explore,Draft,PublishIssues,PublishFiles].next.failed` | when an agent step of ToTickets fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? Fetch (after acting on tracker); Explore (after acting on codebase); Draft; PublishIssues (after acting on tracker); PublishFiles | Fetch, Explore and Draft: the run ends failed, saying which step failed and why; they only read or draft, so nothing is published to hand off. PublishIssues and PublishFiles: the run also ends failed, but first reports what was already published (issue identifiers or file paths) and which approved tickets were not, so the user can finish without creating duplicates. Do not delete or roll back what was created. | assume | Fetch, Explore and Draft route no failed or checkFailed: the engine ends the run failed and its history records the step and the error. An unreadable codebase is not such a failure: see system-failure:roles.codebase. PublishIssues and PublishFiles route failed and checkFailed to ReportPublished, which writes report.md, then the non-success end publishStopped. |
| `referenceNotFound` | What happens when nothing is found at the reference the user passed? | Stop and tell the user where it looked. The user named that reference as the source, so going on from the conversation alone could produce tickets for the wrong work. | assume | Fetch.sourceNotFound → end sourceNotFound with notice.md, as built. |
| `trackerRefuses` | What happens when the tracker refuses or is down, possibly with some issues already created? | Practice, not text: stop and tell the user what was created, what remains unpublished, and the error. Do not switch to local files or delete the issues already created. | fact | PublishIssues.trackerDown writes report.md (Published, Not published, Error) → end publishStopped; its brief forbids local files and undoing issues. Fetch.trackerDown → end trackerDown, before anything is created. |
| `neverApproved` | What happens when the user gives up instead of approving or asking for changes? | End cancelled, nothing published. The text publishes only approved tickets ("Publish the approved tickets") and asks for no draft file. | fact | Quiz declined → end cancelled, no outputs, as built. |
| `system-failure:roles.codebase` | what does the process do when codebase refuses or is down? 1 steps reach it with one outcome and no failure route: ToTickets/Explore | Do not stop the process. Skip the exploration and draft the slices from the gathered context. When presenting the breakdown in the quiz step, tell the user that the codebase could not be explored, so vocabulary, ADRs and prefactoring opportunities were not checked against it. The text marks the step as optional ("Explore the codebase (optional)"); telling the user is common practice, not stated in the text. No separate failure path is needed. | fact | The codebase role's failure and Explore.codebaseUnreadable → Breakdown, setting explorationNote, which the Quiz message shows above the breakdown. |

## Outside systems and their fakes

- tracker: The configured issue tracker, reached with its command. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- codebase: The repository the work is about, with its glossary, ADRs and tracker document. Fake: a git repository in `fixtures/repo`, made by `fixtures/setup.sh`; agents reach it through the start parameter `repository`.

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- The tracker setup reaches the run as parameters: tracker, trackerProject, trackerDoc and readyLabel; the label vocabulary stands in the tracker document: The source says they are provided beforehand and does not say in what form. (source: "The issue tracker and triage label vocabulary should have been provided to you")
- Each ticket's kind (slice, prefactor, expand, migrate, contract, integrate) is recorded in tickets: It keeps the wide-refactor sequence visible to a redraft. (source: "sequence it as **expand–contract**")

## Out of scope

- Working the frontier: any ticket whose blockers are all done, top to bottom for a linear chain: It says how the published tickets are picked up and implemented, after this process ends. (source: "Work the **frontier**: any ticket whose blockers are all done")
- disable-model-invocation and the skill's front matter: A setting of the source's own runtime. (source: "disable-model-invocation: true")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `ToTickets/Fetch` | planner | small | low | `fetched`, `sourceNotFound`, `trackerDown` |
| `ToTickets/Explore` | planner | normal | medium | `explored`, `codebaseUnreadable` |
| `ToTickets/Draft` | planner | big | high | `drafted` |
| `ToTickets/PublishIssues` | planner | normal | medium | `published`, `trackerDown` |
| `ToTickets/PublishFiles` | planner | small | low | `published` |
| `ToTickets/ReportPublished` | planner | small | low | `reported`, `trackerDown` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1606 lines of JSON; 1 process(es), 12 leaves (6 agent), 14 states with composites;
- library: 48 generated files, 6988 lines; 19 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% ToTickets
sequenceDiagram
  participant ToTickets as ToTickets
  participant ToTickets_agent as ToTickets agent
  actor role_user as user
  ToTickets->>ToTickets_agent: Fetch (notice.md, source.md, reference, repository, trackerDoc, trackerProject)
  ToTickets_agent-->>ToTickets: notice.md, source.md, Fetch_rounds, parentIssue
  ToTickets->>ToTickets_agent: Explore (codebase.md, source.md, conversation, repository)
  ToTickets_agent-->>ToTickets: codebase.md, Explore_rounds, explorationNote
  Note over ToTickets: Breakdown
  ToTickets->>ToTickets_agent: Draft (codebase.md, source.md, codebaseNotes, conversation, feedback, tickets)
  ToTickets_agent-->>ToTickets: Draft_rounds, featureSlug, tickets
  ToTickets->>role_user: Quiz: asks quiz
  role_user-->>ToTickets: answers quiz
  Note over ToTickets: again: Quiz —changesAsked→ Draft
  ToTickets->>ToTickets_agent: PublishIssues (report.md, parentIssue, readyLabel, repository, tickets, trackerDoc, trackerProject)
  ToTickets_agent-->>ToTickets: report.md, PublishIssues_rounds, published
  ToTickets->>ToTickets_agent: PublishFiles (featureSlug, repository, tickets)
  ToTickets_agent-->>ToTickets: PublishFiles_rounds, published
  ToTickets->>ToTickets_agent: ReportPublished (report.md, featureSlug, parentIssue, repository, tickets, tracker, trackerDoc, trackerProject)
  ToTickets_agent-->>ToTickets: report.md, ReportPublished_rounds
  Note over ToTickets: again: Fetch —fetched→ Explored
  Note over ToTickets: again: Explore —explored→ Breakdown
  Note over ToTickets: again: Explore —codebaseUnreadable→ Breakdown
  Note over ToTickets: again: PublishIssues —failed→ ReportPublished
  Note over ToTickets: again: PublishFiles —checkFailed→ ReportPublished
  Note over ToTickets: again: PublishFiles —failed→ ReportPublished
```

