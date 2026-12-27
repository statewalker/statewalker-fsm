# RESULT

Verified: 1 process(es) compiled by the Formalize3 compiler from `model.json` (1313 lines) into 45 files (5903 lines). 18 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
warning D2 ToTickets ToTickets: "ToTickets" declares file exploration.md in its cells, but only "Explore" uses it: declare it lower
warning D2 ToTickets ToTickets: "ToTickets" declares file source.md in its cells, but only "FetchReference" uses it: declare it lower
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (ToTickets 43 pairs, 20 covering routes; 6 ms)
cases: ok (11 table leaves, 8529 cases, 24 from cases.json; 821 ms)
  paths-needed: 8 crossings, 8 covered, 0 no path checks; keep 2 of 19 paths: fetch-reference-codebase-unavailable, real-published
  branches: 8 decision branches, 8 taken by a path
PASS       ask-reference-conversation-chosen (published)
PASS       ask-reference-reference-given (published)
PASS       cancelled (cancelled)
PASS       check-failed (checkFailed)
PASS       codebase-down (codebaseDown)
PASS       explore-codebase-unavailable (published)
PASS       explore-revised (published)
PASS       failed (failed)
PASS       fetch-reference-codebase-unavailable (published)
PASS       fetch-reference-document-fetched (published)
PASS       fetch-reference-revised (published)
PASS       publish-files-revised (published)
PASS       publish-issues-tracker-down (trackerDown)
PASS       published (published)
PASS       quiz-cancelled (cancelled)
PASS       quiz-changes-asked (published)
PASS       setup-needed (setupNeeded)
PASS       tracker-down (trackerDown)
  unproved  ToTickets: 10 of 43 pair(s) no path's trace takes, each on a covering route: AskReference:reask, Explore:failed, Draft:failed, Quiz:reask, Explore:checkFailed, Draft:checkFailed, PublishIssues:failed, PublishFiles:failed, PublishIssues:checkFailed, PublishFiles:checkFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
PHASE   ToTickets/Breakdown: dissolved into its parent: it shares 1 cell(s) inside while 5 cross it (a composite groups states that share cells)
EVENT   ToTickets/CheckTracker: trackerMissing → the end setupNeeded: sent as setupNeeded
EVENT   ToTickets/PublishFiles: codebaseUnavailable → the end codebaseDown: sent as codebaseDown
```

## Findings

- contested `D2:ToTickets`: "ToTickets" declares file exploration.md in its cells, but only "Explore" uses it: declare it lower The writer's reason: Both files are shared: FetchReference writes source.md, and Explore and Draft read it when there is one; Explore writes exploration.md, and Draft reads it when the codebase was explored. Those reads are optional because some routes skip the writer, and the check does not count an optional file read as a use. Declared lower, the files would be out of their readers' reach.
- contested `D2:ToTickets`: "ToTickets" declares file source.md in its cells, but only "FetchReference" uses it: declare it lower The writer's reason: Both files are shared: FetchReference writes source.md, and Explore and Draft read it when there is one; Explore writes exploration.md, and Draft reads it when the codebase was explored. Those reads are optional because some routes skip the writer, and the check does not count an optional file read as a use. Declared lower, the files would be out of their readers' reach.
- owner `agent-failure:ToTickets.steps[FetchReference,Explore,PublishFiles,PublishIssues].next.failed`: when an agent step of ToTickets fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? FetchReference (after acting on tracker, codebase); Explore (after acting on codebase); PublishFiles (after acting on codebase); PublishIssues (after acting on tracker)

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `published` | `published` | the shortest route to the end `published` |
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `tracker-down` | `trackerDown` | the shortest route to the end `trackerDown` |
| `codebase-down` | `codebaseDown` | the shortest route to the end `codebaseDown` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `ask-reference-reference-given` | `published` | `AskReference` sends `referenceGiven` back to `FetchReference` twice, the second round with the same answers |
| `ask-reference-conversation-chosen` | `published` | `AskReference` sends `conversationChosen` back to `CheckExplored` once |
| `quiz-changes-asked` | `published` | `Quiz` sends `changesAsked` back to `Draft` twice, the second round with the same answers |
| `fetch-reference-revised` | `published` | the check sends a malformed answer back once: `FetchReference`, `Draft`, `PublishIssues` |
| `explore-revised` | `published` | the check sends a malformed answer back once: `Explore` |
| `publish-files-revised` | `published` | the check sends a malformed answer back once: `PublishFiles` |
| `fetch-reference-document-fetched` | `published` | `FetchReference` sends `documentFetched` |
| `fetch-reference-codebase-unavailable` | `published` | `FetchReference` sends `codebaseUnavailable` |
| `explore-codebase-unavailable` | `published` | `Explore` sends `codebaseUnavailable` |
| `quiz-cancelled` | `cancelled` | `Quiz` sends `cancelled`, declined |
| `publish-issues-tracker-down` | `trackerDown` | `PublishIssues` sends `trackerDown` |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `quizGivenUp` | What happens when the user gives the breakdown up instead of approving it or asking for changes? | The run ends cancelled and nothing is published. The text publishes only approved tickets ("Publish the approved tickets", "Iterate until the user approves the breakdown"). No draft needs to be kept. | fact | Quiz: the declined answer goes to the end cancelled, which gives no outputs. |
| `system-failure:roles.codebase` | what does the process do when codebase refuses or is down? 3 steps reach it with one outcome and no failure route: ToTickets/Explore, ToTickets/Draft, ToTickets/PublishFiles | This is practice, except where the text is quoted. In Explore and Draft, exploring is optional ("Explore the codebase (optional)"), so carry on from the conversation and any fetched reference, and tell the user when presenting the breakdown that the codebase was not explored, so domain vocabulary and ADRs are unchecked. In PublishFiles the ticket files cannot be written without it, so stop and tell the user what failed, which files were written and which were not. Keep the approved breakdown visible in the conversation. | fact | The codebase role's failure codebaseUnavailable: Explore sets explorationGap and goes on to Draft, and Quiz shows it above the breakdown; Draft no longer reaches the codebase; PublishFiles goes to the end codebaseDown, which gives notice and tickets. |
| `referenceMissing` | What happens when nothing is found at the reference the user passed? | The user is asked for another reference. The tickets must come from the source the user pointed at, so silently working from the conversation alone risks the wrong breakdown, and the run is already interactive, so asking costs little. Say where it looked. If the user has no other reference, they can tell it to go on from the conversation or cancel. | assume | FetchReference referenceMissing goes to the form AskReference, which shows notice and offers another reference, going on from the conversation, or cancelling; the end referenceMissing is gone. |
| `trackerDown` | What happens when the issue tracker refuses a call or does not answer, possibly after some issues were created? | The run stops and tells the user what was refused, which issues already exist (with their identifiers and any blocking links or labels still missing) and which tickets remain. Do not switch to local files, because the tickets are meant for the configured tracker ("Publish the tickets to the configured tracker") and splitting them would break the blocking edges. | assume | PublishIssues trackerDown: its brief and check have notice name every ticket as created or remaining; the end trackerDown gives notice. |
| `workFrontier` | Does this process also implement the published tickets, frontier first, or does it end once they are published? | It ends once the tickets are published. The process is to break work into tickets and publish them ("Publish the approved tickets"). "Work the frontier" is guidance for whoever implements the tickets afterwards, which are labelled `ready-for-agent` for agents to pick up. | fact | The end published; working the frontier is in outOfScope. |

## Outside systems and their fakes

- tracker: The real issue tracker the project uses (GitHub, Linear, ...), reached as trackerDoc says. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- codebase: The project's repository: its code, its domain glossary, its ADRs, and the .scratch folder of local tickets. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `repository`.

## Departures (what the model cannot express)

- source.md and exploration.md stay declared on the whole process: Both files are shared: FetchReference writes source.md, and Explore and Draft read it when there is one; Explore writes exploration.md, and Draft reads it when the codebase was explored. Those reads are optional because some routes skip the writer, and the check does not count an optional file read as a use. Declared lower, the files would be out of their readers' reach. (source: "fetch it and read its full body and comments")

## Assumptions and ambiguities

- The run stops when no tracker is configured, before any drafting: The source only says to tell the user to run the setup; without a tracker nothing can be published. (source: "If not, tell the user to run `/setup-matt-pocock-skills`.")
- The acceptance criteria are drafted with the tickets, before the quiz, though the quiz shows only title, blockers and what each delivers: Publishing then only copies what the user approved. (source: "Acceptance criterion 1")
- A breakdown holds at most one wide refactor: The check asks the contract ticket to be blocked by every migrate ticket of the breakdown. (source: "in a ticket blocked by every migrate batch")
- The user's approval stands even when they also answer that the granularity or an edge is not right: The source iterates until the user approves, and the verdict is that approval. (source: "Iterate until the user approves the breakdown.")
- A spec path that cannot be read because the repository cannot is treated as a reference not found: the user is asked for another: The owner's answer on the codebase covers exploring, drafting and publishing, not fetching; the reference cannot be read either way. (source: "fetch it and read its full body and comments")
- Drafting works from what the exploration found and never opens the repository itself: The owner has drafting carry on when the codebase cannot be read; the exploration is the one step that reads it. (source: "Explore the codebase (optional)")

## Out of scope

- Working the published tickets in frontier order, top to bottom for a linear chain: It says how whoever picks the tickets up works them, after this process has ended; the blocking edges it needs are in published. (source: "Work the **frontier**: any ticket whose blockers are all done. For a purely linear chain that means top to bottom.")
- The run of `/setup-matt-pocock-skills` itself: It is another skill the user runs; its results are the parameters tracker, trackerDoc and triageLabel. (source: "tell the user to run `/setup-matt-pocock-skills`")
- The skill's header setting that only a person may invoke it: It belongs to the source's own runtime; here the user starts the run. (source: "disable-model-invocation: true")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `ToTickets/FetchReference` | ticket writer | small | low | `issueFetched`, `documentFetched`, `referenceMissing`, `trackerDown`, `codebaseUnavailable` |
| `ToTickets/Explore` | ticket writer | normal | medium | `explored`, `codebaseUnavailable` |
| `ToTickets/Draft` | ticket writer | big | high | `drafted` |
| `ToTickets/PublishFiles` | ticket writer | small | low | `published`, `codebaseUnavailable` |
| `ToTickets/PublishIssues` | ticket writer | normal | medium | `published`, `trackerDown` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1313 lines of JSON; 1 process(es), 11 leaves (5 agent), 12 states with composites;
- library: 45 generated files, 5903 lines; 18 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% ToTickets
sequenceDiagram
  participant ToTickets as ToTickets
  participant ToTickets_agent as ToTickets agent
  actor role_user as user
  ToTickets->>ToTickets_agent: FetchReference (source.md, repository, trackerDoc, wantedReference)
  ToTickets_agent-->>ToTickets: source.md, FetchReference_rounds, notice, parentIssue
  ToTickets->>role_user: AskReference: asks askReference
  role_user-->>ToTickets: answers askReference
  ToTickets->>ToTickets_agent: Explore (exploration.md, conversation, repository)
  ToTickets_agent-->>ToTickets: exploration.md, Explore_rounds, explorationGap, notice
  ToTickets->>ToTickets_agent: Draft (changeNotes, codebaseNotes, conversation, explorationGap, tickets)
  ToTickets_agent-->>ToTickets: Draft_rounds, featureSlug, tickets
  ToTickets->>role_user: Quiz: asks quiz
  role_user-->>ToTickets: answers quiz
  ToTickets->>ToTickets_agent: PublishIssues (parentIssue, tickets, trackerDoc, triageLabel)
  ToTickets_agent-->>ToTickets: PublishIssues_rounds, notice, published
  ToTickets->>ToTickets_agent: PublishFiles (featureSlug, repository, tickets)
  ToTickets_agent-->>ToTickets: PublishFiles_rounds, notice, published
  Note over ToTickets: again: FetchReference —issueFetched→ CheckExplored
  Note over ToTickets: again: FetchReference —documentFetched→ CheckExplored
  Note over ToTickets: again: FetchReference —codebaseUnavailable→ AskReference
  Note over ToTickets: again: AskReference —referenceGiven→ FetchReference
  Note over ToTickets: again: AskReference —conversationChosen→ CheckExplored
  Note over ToTickets: again: Explore —explored→ Draft
  Note over ToTickets: again: Explore —codebaseUnavailable→ Draft
  Note over ToTickets: again: Quiz —changesAsked→ Draft
```

