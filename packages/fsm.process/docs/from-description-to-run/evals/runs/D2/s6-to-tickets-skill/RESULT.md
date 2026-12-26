# RESULT

Verified: 2 process(es) compiled by the D compiler from `model.json` (1337 lines) into 39 files (4987 lines). 14 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: TicketFile, ToTickets
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (TicketFile 1 pairs, 1 covering routes; ToTickets 36 pairs, 14 covering routes; 5 ms)
cases: ok (14 table leaves, 4237 cases, 10 from cases.json; 293 ms)
  paths-needed: 13 crossings, 6 covered, 7 no path checks; keep 3 of 15 paths: publish-failed, quiz-changes-asked, real-published
  NEEDED      ToTickets: parameter number of TicketFile (WriteTickets → TicketFile/WriteFile): no path checks it where it is used
  NEEDED      ToTickets: parameter title of TicketFile (WriteTickets → TicketFile/WriteFile): no path checks it where it is used
  NEEDED      ToTickets: parameter whatToBuild of TicketFile (WriteTickets → TicketFile/WriteFile): no path checks it where it is used
  NEEDED      ToTickets: parameter criteria of TicketFile (WriteTickets → TicketFile/WriteFile): no path checks it where it is used
  NEEDED      ToTickets: parameter blockedBy of TicketFile (WriteTickets → TicketFile/WriteFile): no path checks it where it is used
  NEEDED      ToTickets: parameter featureSlug of TicketFile (WriteTickets → TicketFile/WriteFile): no path checks it where it is used
  NEEDED      ToTickets: parameter status of TicketFile (WriteTickets → TicketFile/WriteFile): no path checks it where it is used
PASS       cancelled (cancelled)
PASS       check-failed (checkFailed)
PASS       draft-revised (published)
PASS       explore-revised (published)
PASS       failed (failed)
PASS       fetch-document-fetched (published)
PASS       fetch-revised (published)
PASS       publish-failed (publishFailed)
PASS       publish-issues-revised (published)
PASS       published (published)
PASS       quiz-changes-asked (published)
PASS       reference-conversation-only (published)
PASS       reference-not-found (referenceNotFound)
PASS       setup-needed (setupNeeded)
  unproved  ToTickets: 8 of 36 pair(s) no path's trace takes, each on a covering route: Explore:failed, Draft:failed, Quiz:reask, Explore:checkFailed, Draft:checkFailed, WriteTickets:childFailed, PublishIssues:failed, PublishIssues:checkFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   ToTickets/WriteTickets: ticketsWritten → the end published: sent as published
EVENT   ToTickets/PublishIssues: issuesPublished → the end published: sent as published
```

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `published` | `published` | the shortest route to the end `published` |
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `reference-not-found` | `referenceNotFound` | the shortest route to the end `referenceNotFound` |
| `publish-failed` | `publishFailed` | the shortest route to the end `publishFailed` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `quiz-changes-asked` | `published` | `Quiz` sends `changesAsked` back to `Draft` twice, the second round with the same answers |
| `fetch-revised` | `published` | `Fetch`'s check sends a malformed answer back once |
| `explore-revised` | `published` | `Explore`'s check sends a malformed answer back once |
| `draft-revised` | `published` | `Draft`'s check sends a malformed answer back once |
| `publish-issues-revised` | `published` | `PublishIssues`'s check sends a malformed answer back once |
| `reference-conversation-only` | `published` | `Reference` sends `conversationOnly` |
| `fetch-document-fetched` | `published` | `Fetch` sends `documentFetched` |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `unreadable-reference` | What happens when the reference the user passed cannot be read (no such issue or file)? | Stop and tell the user where it looked. This is practice, not text: the text says to fetch the reference and read its full body and comments, and breaking down work without the source the user named would risk producing the wrong tickets. | fact | ToTickets/Fetch: referenceNotFound, with fetchNote, to the end referenceNotFound |
| `quiz-declined` | What happens when the user stops at the quiz without approving or asking for changes? | End cancelled, nothing published. The text settles this: "Iterate until the user approves the breakdown." and "Publish the approved tickets." | fact | ToTickets/Quiz: a decline goes to the end cancelled; only approved reaches Tracker |
| `publish-fails` | What happens when the tracker refuses an issue after some were already published? | The run fails, leaving the published issues as they are, and tells the user which tickets were published (with their identifiers), which were not, and why. The text is silent on this. I accept this choice because deleting or blindly retrying risks losing or duplicating issues, and publishing blockers first means those already published do not refer to missing ones. | assume | ToTickets/PublishIssues: publishFailed, with publishNote, to the end publishFailed |

## Outside systems and their fakes

- tracker: The configured issue tracker. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- codebase: The project's repository, with its glossary and ADRs. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `repository`.

## Departures (what the model cannot express)

- Local ticket files are written under .scratch/<feature-slug>/issues/ in the run's shared data, not in the project's own folder.: Code writes files only in the run's data; the paths below it are the source's, so the folder can be copied as is. (source: "write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md`")

## Assumptions and ambiguities

- The caller gives an earlier exploration's findings in `codebaseNotes`; empty means not explored.: A new run does not see the earlier conversation. (source: "If you have not already explored the codebase")
- The configured tracker, its repository and the triage label are start parameters.: The source has them provided beforehand. (source: "should have been provided to you")
- The local file's Status is the triage label, ready-for-agent by default.: The two templates mark the same readiness. (source: "**Status:** ready-for-agent")

## Out of scope

- Working the frontier of the published tickets.: It is the implementation that follows the end. (source: "Work the **frontier**: any ticket whose blockers are all done.")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `ToTickets/Fetch` | agent | small | low | `issueFetched`, `documentFetched`, `referenceNotFound` |
| `ToTickets/Explore` | agent | normal | medium | `explored` |
| `ToTickets/Draft` | agent | big | high | `drafted` |
| `ToTickets/PublishIssues` | agent | normal | medium | `issuesPublished`, `publishFailed` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1337 lines of JSON; 2 process(es), 14 leaves (4 agent), 16 states with composites;
- library: 39 generated files, 4987 lines; 14 generated paths.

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
  ToTickets_agent-->>ToTickets: source.md, Fetch_rounds, fetchNote, parentIssue
  ToTickets->>ToTickets_agent: Explore (codebase.md, source.md)
  ToTickets_agent-->>ToTickets: codebase.md, Explore_rounds
  ToTickets->>ToTickets_agent: Draft (codebase.md, source.md, quizNotes, tickets)
  ToTickets_agent-->>ToTickets: Draft_rounds, featureSlug, tickets
  ToTickets->>Person: Quiz: asks quiz
  Person-->>ToTickets: answers quiz
  loop each item of vars.tickets
    ToTickets->>+TicketFile: WriteTickets spawns TicketFile (number, title, whatToBuild, criteria, blockedBy, featureSlug, status)
      TicketFile->>Shared: WriteFile writes .scratch/*/issues/*-*.md
    TicketFile-->>-ToTickets: written (WriteTickets joins)
  end
  ToTickets->>ToTickets_agent: PublishIssues (parentIssue, tickets)
  ToTickets_agent-->>ToTickets: PublishIssues_rounds, issues, publishNote
  Note over ToTickets: again: Fetch —documentFetched→ Explored
  Note over ToTickets: again: TakeConversation —conversationTaken→ Explored
  Note over ToTickets: again: Explore —explored→ Draft
  Note over ToTickets: again: Quiz —changesAsked→ Draft
```

