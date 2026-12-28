# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (1549 lines) into 51 files (9061 lines). 26 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: ToTickets
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (ToTickets 44 pairs, 19 covering routes; 5 ms)
cases: ok (15 table leaves, 7453 cases, 22 from cases.json; 740 ms)
  paths-needed: 7 crossings, 7 covered, 0 no path checks; keep 2 of 27 paths: quiz-changes-asked-asked-again, real-as-given
  branches: 9 decision branches, 9 taken by a path
PASS       as-given (ticketsPublished)
PASS       cancelled (cancelled)
PASS       draft-check-failed (stopped)
PASS       draft-failed (stopped)
PASS       explore-check-failed (ticketsPublished)
PASS       explore-failed (ticketsPublished)
PASS       explore-revised (ticketsPublished)
PASS       fetch-check-failed (stopped)
PASS       fetch-failed (stopped)
PASS       fetch-reference-not-found (stopped)
PASS       fetch-revised (ticketsPublished)
PASS       fetch-spec-read (ticketsPublished)
PASS       fetch-tracker-down (stopped)
PASS       publish-issues-check-failed (stopped)
PASS       publish-issues-failed (stopped)
PASS       publish-issues-publishing-held (stopped)
PASS       publish-issues-tracker-down (stopped)
PASS       quiz-changes-asked-asked-again (ticketsPublished)
PASS       quiz-changes-asked (ticketsPublished)
PASS       setup-missing (setupMissing)
PASS       stopped (stopped)
PASS       tickets-published (ticketsPublished)
PASS       write-files-check-failed (stopped)
PASS       write-files-failed (stopped)
PASS       write-files-revised (ticketsPublished)
PASS       write-files-stopped (stopped)
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   ToTickets/FindSource: nothingGiven → the end stopped: sent as stopped
EVENT   ToTickets/PublishIssues: issuesPublished → the end ticketsPublished: sent as ticketsPublished
EVENT   ToTickets/WriteFiles: filesWritten → the end ticketsPublished: sent as ticketsPublished
EVENT   ToTickets/WriteFiles: writingHeld → the end stopped: sent as stopped
EVENT   ToTickets/FetchStopped: fetchStopped → the end stopped: sent as stopped
EVENT   ToTickets/DraftStopped: draftStopped → the end stopped: sent as stopped
EVENT   ToTickets/PublishIssuesStopped: publishIssuesStopped → the end stopped: sent as stopped
EVENT   ToTickets/WriteFilesStopped: writeFilesStopped → the end stopped: sent as stopped
```

## Findings

None is open.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `tickets-published` | `ticketsPublished` | the shortest route to the end `ticketsPublished` |
| `setup-missing` | `setupMissing` | the shortest route to the end `setupMissing` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `stopped` | `stopped` | the shortest route to the end `stopped` |
| `quiz-changes-asked` | `ticketsPublished` | `Quiz` sends `changesAsked` back to `Draft` twice, the second round with the same answers |
| `publish-issues-publishing-held` | `stopped` | `PublishIssues` sends `publishingHeld` back to `EndStopped` once |
| `publish-issues-tracker-down` | `stopped` | `PublishIssues` sends `trackerDown` back to `EndStopped` once |
| `fetch-revised` | `ticketsPublished` | the check sends a malformed answer back once: `Fetch`, `Draft`, `PublishIssues` |
| `explore-revised` | `ticketsPublished` | the check sends a malformed answer back once: `Explore` |
| `write-files-revised` | `ticketsPublished` | the check sends a malformed answer back once: `WriteFiles` |
| `fetch-spec-read` | `ticketsPublished` | `Fetch` sends `specRead` |
| `fetch-reference-not-found` | `stopped` | `Fetch` sends `referenceNotFound` |
| `fetch-tracker-down` | `stopped` | `Fetch` sends `trackerDown` |
| `fetch-check-failed` | `stopped` | `Fetch` sends `checkFailed` |
| `fetch-failed` | `stopped` | `Fetch` sends `failed` |
| `explore-check-failed` | `ticketsPublished` | `Explore` sends `checkFailed` |
| `explore-failed` | `ticketsPublished` | `Explore` sends `failed` |
| `draft-check-failed` | `stopped` | `Draft` sends `checkFailed` |
| `draft-failed` | `stopped` | `Draft` sends `failed` |
| `publish-issues-check-failed` | `stopped` | `PublishIssues` sends `checkFailed` |
| `publish-issues-failed` | `stopped` | `PublishIssues` sends `failed` |
| `write-files-stopped` | `stopped` | `WriteFiles` sends `stopped` |
| `write-files-check-failed` | `stopped` | `WriteFiles` sends `checkFailed` |
| `write-files-failed` | `stopped` | `WriteFiles` sends `failed` |
| `as-given` | `ticketsPublished` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `quiz-changes-asked-asked-again` | `ticketsPublished` | `Quiz` sends `changesAsked` back to `Draft` twice, the second round with the same answers; asked again first (a needed answer left blank): `Quiz` (speculative) |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `referenceMissing` | What happens when nothing is found at the reference the user passed, or the tracker does not answer? | Stop and tell the user where it looked. This is practice, not text: the text says to fetch the reference and read it in full, and tickets drafted without the source the user named could be for the wrong work. The user can run it again with a corrected reference. | fact | Fetch: referenceNotFound and trackerDown go to the end stopped, with notice saying where the planner looked. |
| `end-merges:ToTickets.ends.stopped` | 5 different results all end ToTickets as stopped ("The work could not go on; notice says why."): nothingGiven (FindSource), referenceNotFound (Fetch), trackerDown (PublishIssues), publishingHeld (PublishIssues), writingHeld (WriteFiles). Does whoever started it do something else after some of them, so that they need ends of their own? | No separate ends are needed. The person who started it reads the notice, fixes the cause and runs it again, so one 'stopped' end is enough as long as the notice says what went wrong and, for publishing or writing, which tickets already exist. | assume | The one end stopped gives notice; the checks of PublishIssues and WriteFiles hold the notice to naming every ticket, as published or not, and their stops list the tickets to look for. |
| `quizDeclined` | What happens when the user neither approves the breakdown nor asks for changes, but gives up? | End cancelled, with nothing published. The text allows publishing only approved tickets ('Publish the approved tickets'), and it does not ask for a draft to be kept; the breakdown is still visible in the conversation. | fact | Quiz: declining goes to the end cancelled, which gives no outputs. |
| `publishingBreaks` | What happens when publishing fails after some tickets were already created? | Stop, leave the created tickets in place, and tell the user which were created (with their identifiers) and which were not. This is practice, not text: closing or deleting issues automatically is an unrequested change to the tracker, and because blockers are published first, the ones already created remain usable. | fact | PublishIssues: trackerDown and publishingHeld go to stopped; the brief leaves created issues in place, and the check wants every ticket named in notice. |

## Outside systems and their fakes

- tracker: The configured real issue tracker (GitHub, Linear and the like), reached with its command. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- repository: The project's codebase, with its glossary, ADRs, tracker document and local ticket files. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `repo`.

## Departures (what the model cannot express)

- That a ticket is a complete vertical slice, fits one context window, uses the glossary and holds no file paths is asked of the planner and judged by the user, not checked by a rule: These are judgements no rule over the data can make; the numbering, the edges and the expand-contract order are checked. (source: "Each slice cuts a narrow but COMPLETE path through every layer")

## Assumptions and ambiguities

- When the exploration gives no result, the tickets are drafted without it: The source calls the exploration optional. (source: "Explore the codebase (optional)")
- The integrate-and-verify ticket is blocked by the contract as well as by every migrate batch: The source keeps the sequence and calls this ticket final. (source: "let them share an integration branch that all block a final integrate-and-verify ticket")
- A run with neither a reference nor a conversation stops with a notice: There is nothing to break into tickets. (source: "Work from whatever is already in the conversation context")

## Out of scope

- Working the tickets along the frontier: It says how the published tickets are picked up afterwards; this process ends once they are published. (source: "Work the **frontier**: any ticket whose blockers are all done. For a purely linear chain that means top to bottom.")
- Running the setup skill: Another skill, which the user runs; this process only tells them to. (source: "tell the user to run `/setup-matt-pocock-skills`")
- The skill cannot be started by the model itself: A setting of the source's own runtime; here the user starts the run. (source: "disable-model-invocation: true")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `ToTickets/Fetch` | planner | small | low | `issueRead`, `specRead`, `referenceNotFound`, `trackerDown` |
| `ToTickets/Explore` | planner | normal | medium | `codeExplored` |
| `ToTickets/Draft` | planner | big | high | `ticketsDrafted` |
| `ToTickets/PublishIssues` | planner | normal | medium | `issuesPublished`, `publishingHeld`, `trackerDown` |
| `ToTickets/WriteFiles` | planner | small | low | `filesWritten`, `writingHeld` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1549 lines of JSON; 1 process(es), 15 leaves (5 agent), 17 states with composites;
- library: 51 generated files, 9061 lines; 26 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% ToTickets
sequenceDiagram
  participant ToTickets as ToTickets
  participant ToTickets_agent as ToTickets agent
  actor role_user as user
  ToTickets->>ToTickets_agent: Fetch (source.md, reference, repo, sentFetch, tracker, trackerDoc)
  ToTickets_agent-->>ToTickets: source.md, Fetch_rounds, issueId, notice, parentIssue, sentFetch
  ToTickets->>ToTickets_agent: Explore (codebase.md, source.md, conversation, repo, sentExplore)
  ToTickets_agent-->>ToTickets: codebase.md, Explore_rounds, sentExplore
  Note over ToTickets: Breakdown
  ToTickets->>ToTickets_agent: Draft (codebase.md, source.md, codebaseNotes, conversation, feedback, sentDraft, tickets)
  ToTickets_agent-->>ToTickets: Draft_rounds, feature, sentDraft, tickets
  ToTickets->>role_user: Quiz: asks quiz
  role_user-->>ToTickets: answers quiz
  Note over ToTickets: again: Draft —failed→ DraftStopped
  Note over ToTickets: again: Quiz —changesAsked→ Draft
  ToTickets->>ToTickets_agent: PublishIssues (drafts, parentIssue, readyLabel, repo, trackerDoc)
  ToTickets_agent-->>ToTickets: PublishIssues_rounds, notice, published
  ToTickets->>ToTickets_agent: WriteFiles (drafts, repo)
  ToTickets_agent-->>ToTickets: WriteFiles_rounds, notice, published
  Note over ToTickets: again: Fetch —issueRead→ CheckExplored
  Note over ToTickets: again: Fetch —specRead→ CheckExplored
  Note over ToTickets: again: Fetch —trackerDown→ EndStopped
  Note over ToTickets: again: Fetch —failed→ FetchStopped
  Note over ToTickets: again: Explore —codeExplored→ Breakdown
  Note over ToTickets: again: Explore —checkFailed→ Breakdown
  Note over ToTickets: again: Explore —failed→ Breakdown
  Note over ToTickets: again: PublishIssues —publishingHeld→ EndStopped
  Note over ToTickets: again: PublishIssues —trackerDown→ EndStopped
  Note over ToTickets: again: PublishIssues —failed→ PublishIssuesStopped
  Note over ToTickets: again: WriteFiles —failed→ WriteFilesStopped
```

