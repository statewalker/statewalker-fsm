# RESULT

Verified: 1 process(es) compiled by the Formalize3 compiler from `model.json` (1366 lines) into 48 files (5706 lines). 20 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: ToTickets
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (ToTickets 39 pairs, 19 covering routes; 6 ms)
cases: ok (10 table leaves, 5854 cases, 22 from cases.json; 725 ms)
  paths-needed: 6 crossings, 6 covered, 0 no path checks; keep 2 of 21 paths: quiz-changes-asked, real-published
  branches: 8 decision branches, 8 taken by a path
PASS       cancelled (cancelled)
PASS       check-failed (checkFailed)
PASS       codebase-unavailable (codebaseUnavailable)
PASS       explore-codebase-unavailable (codebaseUnavailable)
PASS       explore-explored (published)
PASS       explore-revised (published)
PASS       failed (failed)
PASS       fetch-revised (published)
PASS       publish-files-codebase-unavailable (codebaseUnavailable)
PASS       publish-issues-codebase-unavailable (codebaseUnavailable)
PASS       publish-issues-revised (published)
PASS       publish-issues-tracker-unavailable (trackerUnavailable)
PASS       published (published)
PASS       quiz-changes-asked (published)
PASS       reference-missing (referenceMissing)
PASS       setup-missing (setupMissing)
PASS       setup-setup-missing-arm-1 (setupMissing)
PASS       setup-setup-missing-arm-2 (setupMissing)
PASS       setup-setup-missing-arm-3 (setupMissing)
PASS       tracker-unavailable (trackerUnavailable)
  unproved  ToTickets: 9 of 39 pair(s) no path's trace takes, each on a covering route: Breakdown/Draft:failed, Explore:failed, Breakdown/Quiz:reask, Breakdown/Draft:checkFailed, Explore:checkFailed, PublishFiles:failed, PublishIssues:failed, PublishFiles:checkFailed, PublishIssues:checkFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
ok
```

## Findings

- owner `agent-failure:ToTickets.steps[Fetch,Explore,PublishFiles,PublishIssues].next.failed`: when an agent step of ToTickets fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? Fetch (after acting on issue tracker, codebase); Explore (after acting on codebase); PublishFiles (after acting on codebase); PublishIssues (after acting on issue tracker, codebase)

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `published` | `published` | the shortest route to the end `published` |
| `setup-missing` | `setupMissing` | the shortest route to the end `setupMissing` |
| `reference-missing` | `referenceMissing` | the shortest route to the end `referenceMissing` |
| `tracker-unavailable` | `trackerUnavailable` | the shortest route to the end `trackerUnavailable` |
| `codebase-unavailable` | `codebaseUnavailable` | the shortest route to the end `codebaseUnavailable` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `explore-explored` | `published` | `Explore` sends `explored` back to `Draft` once |
| `quiz-changes-asked` | `published` | `Quiz` sends `changesAsked` back to `Draft` twice, the second round with the same answers |
| `fetch-revised` | `published` | the check sends a malformed answer back once: `Fetch`, `Draft`, `PublishFiles` |
| `explore-revised` | `published` | the check sends a malformed answer back once: `Explore` |
| `publish-issues-revised` | `published` | the check sends a malformed answer back once: `PublishIssues` |
| `explore-codebase-unavailable` | `codebaseUnavailable` | `Explore` sends `codebaseUnavailable` |
| `publish-files-codebase-unavailable` | `codebaseUnavailable` | `PublishFiles` sends `codebaseUnavailable` |
| `publish-issues-tracker-unavailable` | `trackerUnavailable` | `PublishIssues` sends `trackerUnavailable` |
| `publish-issues-codebase-unavailable` | `codebaseUnavailable` | `PublishIssues` sends `codebaseUnavailable` |
| `setup-setup-missing-arm-1` | `setupMissing` | `Setup` sends `setupMissing` by the arm 1 of its condition: `params.tracker == "none"` |
| `setup-setup-missing-arm-2` | `setupMissing` | `Setup` sends `setupMissing` by the arm 2 of its condition: `trim(params.trackerDoc) == ""` |
| `setup-setup-missing-arm-3` | `setupMissing` | `Setup` sends `setupMissing` by the arm 3 of its condition: `trim(params.triageLabels) == ""` |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `reference-missing` | What happens when nothing is found at the reference the user passed (no such spec, no such issue)? | Stop and tell the user what was looked for. Practice, not text: the text only says to "fetch it and read its full body and comments", and a breakdown made without the source the user named could ticket the wrong work. | fact | Fetch's outcome referenceMissing returns notice (what was looked for and where) and stops the run at the end referenceMissing. |
| `tracker-down` | What happens when the issue tracker or the repository refuses the work or cannot be reached, possibly with some tickets already published? | Stop and tell the user what was refused and which tickets are already published, so they are not published twice. Do not switch to local files. Practice, not text: the text says to publish to "the configured tracker". | fact | Fetch and PublishIssues send trackerUnavailable, and every step on the repository codebaseUnavailable, to ends that give notice: what was refused and which tickets are already published. PublishIssues's brief forbids switching to local files. |
| `breakdown-given-up` | What happens when the user neither approves the breakdown nor asks for changes, but gives it up? | End cancelled, with nothing published. The text says "Publish the approved tickets" and "Iterate until the user approves the breakdown", so an unapproved draft is not published, either to the tracker or as local ticket files. | fact | Quiz's declined answer goes to the end cancelled; both publishing steps are reached only from Quiz's approved answer. |

## Outside systems and their fakes

- issue tracker: The configured real issue tracker (GitHub, Linear, …), worked as the tracker doc says. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- codebase: The project's repository: its code, domain glossary, ADRs, specs, tracker doc and local ticket files. Fake: a git repository in `fixtures/repo`, made by `fixtures/setup.sh`; agents reach it through the start parameter `repo`.

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- The conversation so far is the start parameter request: A run does not see the conversation it was started from. (source: "Work from whatever is already in the conversation context")
- The tracker, its doc, the label vocabulary and an earlier exploration's notes are start parameters: The source says they are provided beforehand or already known; the rules route on them. (source: "should have been provided to you")
- An agent writes the local ticket files: They belong in the project's repository, outside the run's own folder, and their number is only known from the breakdown. (source: "write one file per ticket")
- Each ticket carries a kind (slice, prefactor, expand, migrate, contract, integrate): It lets the check hold the order the source gives to prefactoring and to expand–contract. (source: "sequence it as **expand–contract**")

## Out of scope

- Working the frontier: taking any ticket whose blockers are all done: It says how the published tickets are worked on afterwards, which follows the end of this process; the blocking edges it needs are in published. (source: "Work the **frontier**: any ticket whose blockers are all done. For a purely linear chain that means top to bottom.")
- The skill's invocation setting: It configures the source's own runtime; here the user starts the run. (source: "disable-model-invocation: true")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `ToTickets/Fetch` | ticket writer | small | low | `fetched`, `referenceMissing`, `trackerUnavailable`, `codebaseUnavailable` |
| `ToTickets/Explore` | ticket writer | normal | medium | `explored`, `codebaseUnavailable` |
| `ToTickets/Draft` | ticket writer | big | high | `drafted` |
| `ToTickets/PublishFiles` | ticket writer | small | low | `published`, `codebaseUnavailable` |
| `ToTickets/PublishIssues` | ticket writer | normal | medium | `published`, `trackerUnavailable`, `codebaseUnavailable` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1366 lines of JSON; 1 process(es), 10 leaves (5 agent), 12 states with composites;
- library: 48 generated files, 5706 lines; 20 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% ToTickets
sequenceDiagram
  participant ToTickets as ToTickets
  participant ToTickets_agent as ToTickets agent
  actor role_user as user
  ToTickets->>ToTickets_agent: Fetch (reference.md, reference, repo, tracker, trackerDoc)
  ToTickets_agent-->>ToTickets: reference.md, Fetch_rounds, notice, parentIssue
  Note over ToTickets: Breakdown
  ToTickets->>ToTickets_agent: Draft (codebase.md, reference.md, codebaseNotes, feedback, request, tickets)
  ToTickets_agent-->>ToTickets: Draft_rounds, featureSlug, tickets
  ToTickets->>role_user: Quiz: asks quiz
  role_user-->>ToTickets: answers quiz
  Note over ToTickets: again: Quiz —changesAsked→ Draft
  ToTickets->>ToTickets_agent: Explore (codebase.md, reference.md, repo, request)
  ToTickets_agent-->>ToTickets: codebase.md, Explore_rounds, notice
  ToTickets->>ToTickets_agent: PublishFiles (featureSlug, readyLabel, repo, tickets)
  ToTickets_agent-->>ToTickets: PublishFiles_rounds, notice, published
  ToTickets->>ToTickets_agent: PublishIssues (parentIssue, readyLabel, repo, tickets, trackerDoc, triageLabels)
  ToTickets_agent-->>ToTickets: PublishIssues_rounds, notice, published
  Note over ToTickets: again: Fetch —fetched→ Explored
  Note over ToTickets: again: Explore —explored→ Breakdown
```

