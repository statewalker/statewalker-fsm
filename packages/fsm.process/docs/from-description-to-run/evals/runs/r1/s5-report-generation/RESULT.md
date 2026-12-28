# RESULT

Verified with stand-ins, no real agent tried: 2 process(es) compiled by the Formalize3 compiler from `model.json` (1232 lines) into 38 files (7989 lines). 17 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Report, Section
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Report 25 pairs, 12 covering routes; Section 14 pairs, 4 covering routes; 4 ms)
cases: ok (15 table leaves, 2410 cases, 5 from cases.json; 1 events produced only with route data; 223 ms)
  paths-needed: 17 crossings, 17 covered, 0 no path checks; keep 2 of 18 paths: real-approved, section-review-accepted-as-is
  branches: 0 decision branches, 0 taken by a path
PASS       abandoned (abandoned)
PASS       approve-outline-abandoned (abandoned)
PASS       approve-outline-sent-back-asked-again (approved)
PASS       approve-outline-sent-back (approved)
PASS       approved (approved)
PASS       check-failed (checkFailed)
PASS       failed (failed)
PASS       final-approval-abandoned (abandoned)
PASS       final-approval-changes-asked-asked-again (approved)
PASS       final-approval-changes-asked (approved)
PASS       propose-outline-revised (approved)
PASS       section-draft-revise (approved)
PASS       section-draft-stopped-draft-stopped-elsewhere (checkFailed)
PASS       section-review-accepted-as-is (approved)
PASS       section-review-fixes-needed-twice (approved)
PASS       section-review-revise (approved)
PASS       section-review-stopped-review-stopped-elsewhere (checkFailed)
  unproved  Report: 3 of 25 pair(s) no path's trace takes, each on a covering route: WriteSections:childFailed, Assembly/Frame:failed, Assembly/Frame:checkFailed
  unproved  Section: 2 of 14 pair(s) no path's trace takes, each on a covering route: Draft:checkFailed, Review:checkFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Report/NameFailure: failureNamed → the end checkFailed: sent as checkFailed
EVENT   Section/Publish: published → the end accepted: sent as accepted
EVENT   Section/RecordStop: stopRecorded → the end sectionFailed: sent as sectionFailed
```

## Findings

None is open. The compiler dropped 2 path(s) its own data could not take (Notes below); a way no path takes stands in the checks above as `unproved`.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `approved` | `approved` | the shortest route to the end `approved` |
| `abandoned` | `abandoned` | the shortest route to the end `abandoned` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `approve-outline-sent-back` | `approved` | `ApproveOutline` sends `sentBack` back to `ProposeOutline` twice, the second round with the same answers |
| `final-approval-changes-asked` | `approved` | `FinalApproval` sends `changesAsked` back to `WriteSections` twice, the second round with the same answers |
| `propose-outline-revised` | `approved` | the check sends a malformed answer back once: `ProposeOutline`, `Frame` |
| `approve-outline-abandoned` | `abandoned` | `ApproveOutline` sends `abandoned`, declined |
| `final-approval-abandoned` | `abandoned` | `FinalApproval` sends `abandoned`, declined |
| `section-review-accepted-as-is` | `approved` | one Section: loop `fixRounds` spent, `Review` sends `acceptedAsIs`, on the route of `approved` |
| `section-review-fixes-needed-twice` | `approved` | one Section: loop `fixRounds` taken twice, on the route of `approved` |
| `section-draft-stopped-draft-stopped-elsewhere` | `checkFailed` | one Section: `DraftStopped` sends `draftStopped`, on the route of `write-sections-section-missing` |
| `section-review-stopped-review-stopped-elsewhere` | `checkFailed` | one Section: `ReviewStopped` sends `reviewStopped`, on the route of `write-sections-section-missing` |
| `section-draft-revise` | `approved` | one Section: the check sends `Draft`'s malformed answer back once, on the route of `approved` |
| `section-review-revise` | `approved` | one Section: the check sends `Review`'s malformed answer back once, on the route of `approved` |
| `approve-outline-sent-back-asked-again` | `approved` | `ApproveOutline` sends `sentBack` back to `ProposeOutline` twice, the second round with the same answers; asked again first (a needed answer left blank): `Brief`, `ApproveOutline` (speculative) |
| `final-approval-changes-asked-asked-again` | `approved` | `FinalApproval` sends `changesAsked` back to `WriteSections` twice, the second round with the same answers; asked again first (a needed answer left blank): `FinalApproval` (speculative) |

Notes:
- path write-sections-section-missing dropped: not realizable by the generated data (WriteSections: Section has no end outside the join)
- path write-sections-section-missing-none dropped: not realizable by the generated data (WriteSections: Section has no end outside the join)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `agentStops` | What happens when the assistant, a writer or a reviewer gives no usable result after its retries? | (assume) The run stops as failed, and whoever started it sees why. The process exists to answer every question, so a report must not go on without a section. The text allows cancelling only at the outline or final approval, so a technical failure should not add another decision point for the requester. | assume | Report: a stop of ProposeOutline or Frame ends the run on the engine's failed or checkFailed with its reason; a stopped section goes through Section.RecordStop and Report.NameFailure to checkFailed. |
| `child-failure:Report/WriteSections.next.childFailed` | when one Section child fails, what happens to the others and to Report? Today the whole run fails | (assume) Keep the current behaviour: the whole run fails and shows which section failed and why. The other section runs can be stopped, since the report cannot be assembled unless every section is accepted. A section that still has reviewer notes after two rounds of fixes is not a failure: it is accepted with its notes, as the text says. | assume | Section.stops and RecordStop give the reason; Report.WriteSections sends sectionMissing to NameFailure, which writes failure.md, then the run ends checkFailed. Section.Review's acceptedAsIs still ends accepted, with its notes. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- A requester who declines the brief abandons the report: The source names cancelling only at the outline and at the final approval; abandoned is its only end that is not the goal. (source: "abandoned when the requester cancels at the outline or at the final approval")
- The requester gives at least one question, and each question once: The outline has one section per question, so without a question there is no section, and a repeated one would give two alike. (source: "up to eight questions the report must answer")
- A section sent through step 3 again gets two new rounds of fixes, and its new notes replace the old ones: It goes through step 3 again as a whole, and only notes on the current text are remaining notes. (source: "only those sections go through step 3 again")
- The introduction and the conclusion are written anew each time the report is assembled: They must fit the changed sections, and the source has the report assembled again. (source: "before the report is assembled again")
- The appendix is left out when no reviewer note remains: There is nothing to list. (source: "Remaining reviewer notes are listed in an appendix")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Report/ProposeOutline` | assistant | normal | medium | `proposed` |
| `Report/Frame` | assistant | normal | medium | `framed` |
| `Section/Draft` | writer | normal | medium | `drafted` |
| `Section/Review` | reviewer | normal | medium | `reviewAccepted`, `fixesNeeded` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1232 lines of JSON; 2 process(es), 15 leaves (4 agent), 19 states with composites;
- library: 38 generated files, 7989 lines; 17 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Report
sequenceDiagram
  participant Report as Report
  actor role_requester as requester
  participant Report_agent as Report agent
  participant Shared as Run's shared data
  participant Section as Section
  participant Section_agent as Section agent
  Report->>role_requester: Brief: asks brief
  role_requester-->>Report: answers brief
  Note over Report: Outline
  Report->>Report_agent: ProposeOutline (audience, outlineComments, questions, sections, subject, title)
  Report_agent-->>Report: ProposeOutline_rounds, sections, title
  Report->>role_requester: ApproveOutline: asks approveOutline
  role_requester-->>Report: answers approveOutline
  Note over Report: again: ApproveOutline —sentBack→ ProposeOutline
  Shared-->>Report: WriteSections reads sections/*.md
  loop each item of vars.sections
    Report->>+Section: WriteSections spawns Section (heading, question, bullets, title, subject, audience, changes, previous)
      Section->>Section_agent: Draft (section.md, audience, bullets, changes, heading, previous, question, reviewNotes, sentDraft, subject, title)
      Section_agent-->>Section: section.md, Draft_rounds, sentDraft
      Section->>Section_agent: Review (section.md, audience, bullets, changes, fixRounds, heading)
      Section_agent-->>Section: Review_rounds, fixRounds, remainingNotes, reviewNotes
      Section->>Shared: Publish writes sections/*.md
      Section->>Shared: Publish writes notes/*.md
      Section->>Shared: RecordStop writes failures/*.md
      Note over Section: again: Draft —failed→ DraftStopped
      Note over Section: again: Review —acceptedAsIs→ Publish
      Note over Section: again: Review —fixesNeeded→ Draft
      Note over Section: again: Review —failed→ ReviewStopped
      Note over Section: again: ReviewStopped —reviewStopped→ RecordStop
    Section-->>-Report: accepted | sectionFailed (WriteSections joins)
  end
  Note over Report: Assembly
  Shared-->>Report: JoinSections reads sections/*.md
  Report->>Report_agent: Frame (conclusion.md, introduction.md, sections.md, audience, sentFrame, sentFrame2, subject, title)
  Report_agent-->>Report: conclusion.md, introduction.md, Frame_rounds, sentFrame, sentFrame2
  Shared-->>Report: Assemble reads notes/*.md
  Shared-->>Report: NameFailure reads failures/*.md
  Report->>role_requester: FinalApproval: asks finalApproval
  role_requester-->>Report: answers finalApproval
  Note over Report: again: FinalApproval —changesAsked→ WriteSections
```

