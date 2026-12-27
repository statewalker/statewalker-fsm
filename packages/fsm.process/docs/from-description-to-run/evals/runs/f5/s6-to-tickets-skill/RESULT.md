# RESULT

Verified with stand-ins, no real agent tried: 2 process(es) compiled by the Formalize3 compiler from `model.json` (1843 lines) into 59 files (9059 lines). 31 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: TicketFile, ToTickets
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (TicketFile 1 pairs, 1 covering routes; ToTickets 48 pairs, 22 covering routes; 12 ms)
cases: ok (17 table leaves, 5741 cases, 23 from cases.json; 812 ms)
  paths-needed: 16 crossings, 16 covered, 0 no path checks; keep 3 of 32 paths: as-given, ask-reference-reference-corrected-asked-again, real-as-given
  branches: 8 decision branches, 8 taken by a path
PASS       as-given (published)
PASS       ask-reference-reference-corrected-asked-again (published)
PASS       ask-reference-reference-corrected (published)
PASS       cancelled (cancelled)
PASS       configured-setup-needed-arm-1 (setupNeeded)
PASS       configured-setup-needed-arm-2 (setupNeeded)
PASS       draft-check-failed (draftFailed)
PASS       draft-failed-2 (draftFailed)
PASS       draft-failed (draftFailed)
PASS       explore-check-failed (published)
PASS       explore-codebase-missing (published)
PASS       explore-explored (published)
PASS       explore-failed (published)
PASS       explore-revised (published)
PASS       fetch-check-failed (fetchFailed)
PASS       fetch-document-fetched (published)
PASS       fetch-failed-2 (fetchFailed)
PASS       fetch-failed (fetchFailed)
PASS       fetch-revised (published)
PASS       find-created-check-failed (publishFailed)
PASS       find-created-created-found (publishFailed)
PASS       find-created-failed (publishFailed)
PASS       find-created-revised (publishFailed)
PASS       find-created-tracker-down (publishFailed)
PASS       publish-failed-2 (publishFailed)
PASS       publish-failed (publishFailed)
PASS       published (published)
PASS       quiz-cancelled (cancelled)
PASS       quiz-changes-asked-asked-again (published)
PASS       quiz-changes-asked (published)
PASS       setup-needed (setupNeeded)
  unproved  ToTickets: 2 of 48 pair(s) no path's trace takes, each on a covering route: WriteFiles:childFailed, ReportFiles:publishFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   ToTickets/Configured: setupMissing → the end setupNeeded: sent as setupNeeded
EVENT   ToTickets/ReportDraft: draftReported → the end draftFailed: sent as draftFailed
EVENT   ToTickets/WriteFiles: filesWritten → the end published: sent as published
EVENT   ToTickets/Publish: issuesPublished → the end published: sent as published
EVENT   ToTickets/ReportFetch: fetchReported → the end fetchFailed: sent as fetchFailed
EVENT   ToTickets/ReportUnpublished: issuesReported → the end publishFailed: sent as publishFailed
EVENT   ToTickets/ReportFiles: filesReported → the end publishFailed: sent as publishFailed
```

## Findings

None is open.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `published` | `published` | the shortest route to the end `published` |
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `fetch-failed` | `fetchFailed` | the shortest route to the end `fetchFailed` |
| `publish-failed` | `publishFailed` | the shortest route to the end `publishFailed` |
| `draft-failed` | `draftFailed` | the shortest route to the end `draftFailed` |
| `ask-reference-reference-corrected` | `published` | `AskReference` sends `referenceCorrected` back to `Fetch` twice, the second round with the same answers |
| `explore-explored` | `published` | `Explore` sends `explored` back to `Draft` once |
| `explore-codebase-missing` | `published` | `Explore` sends `codebaseMissing` back to `Draft` once |
| `explore-check-failed` | `published` | `Explore` sends `checkFailed` back to `Draft` once |
| `explore-failed` | `published` | `Explore` sends `failed` back to `Draft` once |
| `quiz-changes-asked` | `published` | `Quiz` sends `changesAsked` back to `Draft` twice, the second round with the same answers |
| `find-created-created-found` | `publishFailed` | `FindCreated` sends `createdFound` back to `ReportUnpublished` once |
| `find-created-tracker-down` | `publishFailed` | `FindCreated` sends `trackerDown` back to `ReportUnpublished` once |
| `find-created-check-failed` | `publishFailed` | `FindCreated` sends `checkFailed` back to `ReportUnpublished` once |
| `find-created-failed` | `publishFailed` | `FindCreated` sends `failed` back to `ReportUnpublished` once |
| `fetch-revised` | `published` | the check sends a malformed answer back once: `Fetch`, `Draft` |
| `explore-revised` | `published` | the check sends a malformed answer back once: `Explore` |
| `find-created-revised` | `publishFailed` | the check sends a malformed answer back once: `Publish`, `FindCreated` |
| `fetch-document-fetched` | `published` | `Fetch` sends `documentFetched` |
| `fetch-check-failed` | `fetchFailed` | `Fetch` sends `checkFailed` |
| `fetch-failed-2` | `fetchFailed` | `Fetch` sends `failed` |
| `draft-check-failed` | `draftFailed` | `Draft` sends `checkFailed` |
| `draft-failed-2` | `draftFailed` | `Draft` sends `failed` |
| `quiz-cancelled` | `cancelled` | `Quiz` sends `cancelled`, declined |
| `publish-failed-2` | `publishFailed` | `Publish` sends `failed` |
| `configured-setup-needed-arm-1` | `setupNeeded` | `Configured` sends `setupNeeded` by the arm 1 of its condition: `params.tracker == "none"` |
| `configured-setup-needed-arm-2` | `setupNeeded` | `Configured` sends `setupNeeded` by the arm 2 of its condition: `trim(params.triageLabels) == ""` |
| `as-given` | `published` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `ask-reference-reference-corrected-asked-again` | `published` | `AskReference` sends `referenceCorrected` back to `Fetch` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `AskReference` (speculative) |
| `quiz-changes-asked-asked-again` | `published` | `Quiz` sends `changesAsked` back to `Draft` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `Quiz` (speculative) |

Notes:
- path publish-revised dropped: not realizable by the generated data (Publish sends revise, not published)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `reference-not-found` | What happens when the reference the user passed names nothing that can be fetched? | Ask the user for another reference. Tell them what could not be fetched; do not silently draft from the conversation alone. The text says to fetch a passed reference but is silent on failure; asking is normal practice, because tickets drawn from the wrong or a missing source would be wasted. | fact | Fetch sends referenceNotFound to AskReference, whose message names the reference and what was tried; the new reference goes back to Fetch. |
| `agent-failure:ToTickets.steps[Fetch,Explore,Publish].next.failed` | when an agent step of ToTickets fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? Fetch (after acting on tracker); Explore (after acting on codebase); Publish (after acting on tracker) | Fetch: ending failed is right, saying which reference failed and why; it only reads, so there is nothing to keep (a reference that names nothing is not this case: ask for another one). Explore: do not end the run; the step is optional, so draft the tickets without it and tell the user the codebase was not explored. Publish: end failed, but keep a report of which tickets were created (identifiers or file paths) and which approved tickets remain unpublished, so the user can finish without creating duplicates. The text covers none of these failures; this is practice. | assume | failed and checkFailed: Fetch goes to ReportFetch and ends fetchFailed; Explore goes on to Breakdown with codebaseWarning shown in Quiz; Publish goes to FindCreated, then ReportUnpublished, and ends publishFailed. A ticket file that fails goes to ReportFiles. |
| `tracker-refuses` | What happens when the tracker refuses or is down, possibly with some issues already created? | Stop and tell the user what was created (identifiers or links) and what is still unpublished. Do not delete what was created, and do not switch to local files, because the text says to publish to the configured tracker. | assume | Publish sends trackerDown with created and notice to ReportUnpublished, end publishFailed; its brief forbids deleting issues and falling back to local files. |
| `codebase-missing` | What happens when the codebase cannot be read? | Draft the tickets without it, and tell the user the codebase was not read, so prefactoring opportunities, glossary terms and ADRs were not checked. The text marks the step "(optional)", and the user still reviews the breakdown before anything is published. | fact | Explore sends codebaseMissing to Breakdown; codebaseWarning tells the user in Quiz. |
| `user-gives-up` | What happens when the user neither approves the breakdown nor asks for changes, but gives it up? | End cancelled, with nothing published. The text publishes only "the approved tickets" and asks for no saved draft. | fact | The declined answers of AskReference and Quiz end cancelled; nothing is published or saved. |
| `agent-failure:ToTickets.steps[Draft].next.failed` | when an agent step of ToTickets fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? Draft | Yes, for Draft it is right to end the run as failed. Without a valid breakdown there is nothing to quiz the user on or publish, so no separate hand-off or partial-result path is needed. The failure should tell the user why drafting failed so they can re-run. The text does not cover this case. | assume | Draft sends failed, checkFailed and notDraftable to ReportDraft, which writes why in report.md; the run ends draftFailed (not a success), with nothing published. |

## Outside systems and their fakes

- tracker: The configured issue tracker, reached as its tracker document says. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- codebase: The repository the work is about, with its domain glossary and ADRs. Fake: a git repository in `fixtures/shop`, made by `fixtures/setup.sh`; agents reach it through the start parameter `codebase`.

## Departures (what the model cannot express)

- The local ticket files are written under .scratch/<feature-slug>/issues/ in the run's shared data, not straight into the repository's working tree.: Code writes files only inside the run. This keeps one file per ticket, built exactly from the template; the folder is copied into the repository as it is. (source: "write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md`")

## Assumptions and ambiguities

- What the conversation holds, the reference, the configured tracker with its document and labels, and an earlier exploration's notes are start parameters.: A run has no conversation before it: the caller passes what was in it. (source: "Work from whatever is already in the conversation context.")
- A local ticket file always has the status ready-for-agent, whatever ticketLabel says.: The local template fixes the status; the source allows another label only for a real tracker. (source: "**Status:** ready-for-agent")
- Linking a ticket as a sub-issue does not count as modifying the parent issue.: The source asks for the link and forbids changing the parent: its text, labels and state stay untouched. (source: "Do NOT close or modify any parent issue.")

## Out of scope

- Working the frontier: taking any ticket whose blockers are all done.: It is how the published tickets are worked afterwards; this process ends once they are published. Their blocking edges, which the frontier is read from, are published with them. (source: "Work the **frontier**: any ticket whose blockers are all done. For a purely linear chain that means top to bottom.")
- The skill's front matter, disable-model-invocation included.: It configures the source's own runtime: here the user starts the run. (source: "disable-model-invocation: true")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `ToTickets/Fetch` | ticket writer | small | low | `issueFetched`, `documentFetched`, `referenceNotFound`, `trackerDown` |
| `ToTickets/Explore` | ticket writer | normal | medium | `explored`, `codebaseMissing` |
| `ToTickets/Draft` | ticket writer | big | high | `drafted`, `notDraftable` |
| `ToTickets/Publish` | ticket writer | normal | medium | `issuesPublished`, `trackerDown` |
| `ToTickets/FindCreated` | ticket writer | small | low | `createdFound`, `trackerDown` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1843 lines of JSON; 2 process(es), 17 leaves (5 agent), 21 states with composites;
- library: 59 generated files, 9059 lines; 31 generated paths.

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
  Note over ToTickets: GatherContext
  ToTickets->>ToTickets_agent: Fetch (material.md, codebase, sentFetch, sourceRef, trackerDoc)
  ToTickets_agent-->>ToTickets: material.md, Fetch_rounds, fetchedIssue, notice, sentFetch, sourceIssue
  ToTickets->>role_user: AskReference: asks askReference
  role_user-->>ToTickets: answers askReference
  Note over ToTickets: again: AskReference —referenceCorrected→ Fetch
  Note over ToTickets: Breakdown
  ToTickets->>ToTickets_agent: Draft (codebase.md, material.md, codebaseNotes, codebaseWarning, feedback, request, tickets)
  ToTickets_agent-->>ToTickets: Draft_rounds, feature, notice, tickets
  ToTickets->>role_user: Quiz: asks quiz
  role_user-->>ToTickets: answers quiz
  Note over ToTickets: again: Quiz —changesAsked→ Draft
  ToTickets->>ToTickets_agent: Explore (codebase.md, material.md, codebase, request, sentExplore)
  ToTickets_agent-->>ToTickets: codebase.md, Explore_rounds, codebaseGap, codebaseWarning, sentExplore
  loop each item of vars.tickets
    ToTickets->>+TicketFile: WriteFiles spawns TicketFile (feature, number, title, whatToBuild, blockers, criteria)
      TicketFile->>Shared: WriteTicket writes .scratch/*/issues/*-*.md
    TicketFile-->>-ToTickets: written (WriteFiles joins)
  end
  ToTickets->>ToTickets_agent: Publish (sourceIssue, ticketLabel, tickets, trackerDoc, triageLabels)
  ToTickets_agent-->>ToTickets: Publish_rounds, created, notice, published
  Shared-->>ToTickets: ReportFiles reads .scratch/*/issues/*-*.md
  ToTickets->>ToTickets_agent: FindCreated (sourceIssue, tickets, trackerDoc)
  ToTickets_agent-->>ToTickets: FindCreated_rounds, created, notice
  Note over ToTickets: again: GatherContext —issueFetched→ Explored
  Note over ToTickets: again: GatherContext —documentFetched→ Explored
  Note over ToTickets: again: GatherContext —checkFailed→ ReportFetch
  Note over ToTickets: again: GatherContext —failed→ ReportFetch
  Note over ToTickets: again: Breakdown —checkFailed→ ReportDraft
  Note over ToTickets: again: Breakdown —failed→ ReportDraft
  Note over ToTickets: again: Explore —explored→ Breakdown
  Note over ToTickets: again: Explore —codebaseMissing→ Breakdown
  Note over ToTickets: again: Explore —checkFailed→ Breakdown
  Note over ToTickets: again: Explore —failed→ Breakdown
  Note over ToTickets: again: Publish —failed→ FindCreated
  Note over ToTickets: again: FindCreated —createdFound→ ReportUnpublished
  Note over ToTickets: again: FindCreated —trackerDown→ ReportUnpublished
  Note over ToTickets: again: FindCreated —checkFailed→ ReportUnpublished
  Note over ToTickets: again: FindCreated —failed→ ReportUnpublished
```

