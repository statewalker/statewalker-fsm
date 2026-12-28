# RESULT

Verified with stand-ins, no real agent tried: 2 process(es) compiled by the Formalize3 compiler from `model.json` (1265 lines) into 40 files (8669 lines). 19 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Report, Section
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Report 26 pairs, 10 covering routes; Section 12 pairs, 5 covering routes; 8 ms)
cases: ok (14 table leaves, 1859 cases, 5 from cases.json; 1 events produced only with route data; 311 ms)
  paths-needed: 17 crossings, 17 covered, 0 no path checks; keep 2 of 20 paths: real-approved, section-review-accepted-as-is
  branches: 0 decision branches, 0 taken by a path
PASS       abandoned (abandoned)
PASS       approve-outline-abandoned (abandoned)
PASS       approve-outline-sent-back-asked-again (approved)
PASS       approve-outline-sent-back (approved)
PASS       approved (approved)
PASS       final-approval-abandoned (abandoned)
PASS       final-approval-changes-asked-asked-again (approved)
PASS       final-approval-changes-asked (approved)
PASS       propose-outline-check-failed (stopped)
PASS       propose-outline-failed (stopped)
PASS       propose-outline-revised (approved)
PASS       section-draft-revise (approved)
PASS       section-end-could-not-work-could-not-work-elsewhere (stopped)
PASS       section-review-accepted-as-is (approved)
PASS       section-review-fixes-needed-twice (approved)
PASS       section-review-revise (approved)
PASS       stopped (stopped)
PASS       write-frame-check-failed (stopped)
PASS       write-frame-failed (stopped)
  unproved  Report: 1 of 26 pair(s) no path's trace takes, each on a covering route: WriteSections:childFailed
  unproved  Section: 2 of 12 pair(s) no path's trace takes, each on a covering route: Writing/Review:failed, Writing/Review:checkFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Report/WriteSections: sectionMissing → the end stopped: sent as stopped
EVENT   Report/ProposeOutlineStopped: proposeOutlineStopped → the end stopped: sent as stopped
EVENT   Report/WriteFrameStopped: writeFrameStopped → the end stopped: sent as stopped
```

## Findings

None is open.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `approved` | `approved` | the shortest route to the end `approved` |
| `abandoned` | `abandoned` | the shortest route to the end `abandoned` |
| `stopped` | `stopped` | the shortest route to the end `stopped` |
| `approve-outline-sent-back` | `approved` | `ApproveOutline` sends `sentBack` back to `ProposeOutline` twice, the second round with the same answers |
| `final-approval-changes-asked` | `approved` | `FinalApproval` sends `changesAsked` back to `WriteSections` twice, the second round with the same answers |
| `propose-outline-revised` | `approved` | the check sends a malformed answer back once: `ProposeOutline`, `WriteFrame` |
| `propose-outline-check-failed` | `stopped` | `ProposeOutline` sends `checkFailed` |
| `propose-outline-failed` | `stopped` | `ProposeOutline` sends `failed` |
| `approve-outline-abandoned` | `abandoned` | `ApproveOutline` sends `abandoned`, declined |
| `write-frame-check-failed` | `stopped` | `WriteFrame` sends `checkFailed` |
| `write-frame-failed` | `stopped` | `WriteFrame` sends `failed` |
| `final-approval-abandoned` | `abandoned` | `FinalApproval` sends `abandoned`, declined |
| `section-review-accepted-as-is` | `approved` | one Section: loop `fixRounds` spent, `Review` sends `acceptedAsIs`, on the route of `approved` |
| `section-review-fixes-needed-twice` | `approved` | one Section: loop `fixRounds` taken twice, on the route of `approved` |
| `section-end-could-not-work-could-not-work-elsewhere` | `stopped` | one Section: `EndCouldNotWork` sends `couldNotWork`, on the route of `stopped` |
| `section-draft-revise` | `approved` | one Section: the check sends `Draft`'s malformed answer back once, on the route of `approved` |
| `section-review-revise` | `approved` | one Section: the check sends `Review`'s malformed answer back once, on the route of `approved` |
| `approve-outline-sent-back-asked-again` | `approved` | `ApproveOutline` sends `sentBack` back to `ProposeOutline` twice, the second round with the same answers; asked again first (a needed answer left blank): `Brief`, `ApproveOutline` (speculative) |
| `final-approval-changes-asked-asked-again` | `approved` | `FinalApproval` sends `changesAsked` back to `WriteSections` twice, the second round with the same answers; asked again first (a needed answer left blank): `FinalApproval` (speculative) |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `agentStops` | What happens when an AI agent cannot deliver its part (the outline, a section, a review, the introduction)? | The run ends stopped, saying which part stopped and why. The text does not cover this. As common practice, a transient failure can be retried a small number of times before stopping. A failure is not "abandoned", because the text reserves that for the requester cancelling. | assume | Report: the end stopped with its output stopped, reached by the process's stops rule (ProposeOutline, WriteFrame) and by WriteSections' sectionMissing and childFailed. An answer that fails its check is sent back, at most 3 calls, before the step stops; an agent that reports it cannot work stops at once, the optional retry is not modelled. |
| `frameChanges` | At the final approval, may the requester also ask for changes to the title, the introduction or the conclusion? | No: only sections can be named; the introduction and the conclusion are written anew at each assembly. The text says "asks for changes to named sections; only those sections go through step 3 again before the report is assembled again", and step 4 has the assistant write the introduction and conclusion as part of assembly. | fact | Report: FinalApproval's changesAsked takes only ids of sections and goes to WriteSections, which skips the others; Assemble then runs WriteFrame again. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- A requester who declines the brief abandons the report: The source names the cancel at the outline and the final approval only; abandoned is its one end that is not the goal. (source: "abandoned when the requester cancels at the outline or at the final approval")
- A section sent through step 3 again has two new rounds of fixes, and its new notes replace the old ones: The source sends it through step 3 again, which has that bound. (source: "only those sections go through step 3 again")
- The requester names sections by the outline's ids and writes the changes in one text, which each named section's writer reads for its own part: A form has flat fields. (source: "asks for changes to named sections")
- The report has no appendix when no reviewer notes remain: There is nothing to list. (source: "Remaining reviewer notes are listed in an appendix")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Report/ProposeOutline` | assistant | normal | medium | `proposed` |
| `Report/WriteFrame` | assistant | normal | medium | `framed` |
| `Section/Draft` | writer | normal | medium | `drafted` |
| `Section/Review` | reviewer | normal | medium | `sectionPassed`, `fixesNeeded` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1265 lines of JSON; 2 process(es), 14 leaves (4 agent), 19 states with composites;
- library: 40 generated files, 8669 lines; 19 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Report
sequenceDiagram
  participant Report as Report
  actor role_requester as requester
  participant Report_agent as Report agent
  participant Section as Section
  participant Section_agent as Section agent
  participant Shared as Run's shared data
  Report->>role_requester: Brief: asks brief
  role_requester-->>Report: answers brief
  Note over Report: Outline
  Report->>Report_agent: ProposeOutline (audience, outlineComments, questions, sections, subject, title)
  Report_agent-->>Report: ProposeOutline_rounds, sections, title
  Report->>role_requester: ApproveOutline: asks approveOutline
  role_requester-->>Report: answers approveOutline
  Note over Report: again: ProposeOutline —failed→ ProposeOutlineStopped
  Note over Report: again: ApproveOutline —sentBack→ ProposeOutline
  loop each item of vars.sections
    Report->>+Section: WriteSections spawns Section (id, heading, question, points, title, subject, audience, changes, currentBody)
      Note over Section: Writing
      Section->>Section_agent: Draft (section.md, audience, changes, currentBody, heading, id, points, question, reviewNotes, sentDraft, subject, title)
      Section_agent-->>Section: section.md, Draft_rounds, sentDraft
      Section->>Section_agent: Review (section.md, audience, changes, fixRounds, heading, id, points)
      Section_agent-->>Section: Review_rounds, fixRounds, remainingNotes, reviewNotes
      Note over Section: again: Review —fixesNeeded→ Draft
      Note over Section: again: Review —failed→ EndCouldNotWork
      Section->>Shared: Publish writes sections/*.md
      Section->>Shared: Publish writes notes/*.md
      Note over Section: again: Writing —acceptedAsIs→ Publish
    Section-->>-Report: checkFailed | accepted | couldNotWork (WriteSections joins)
  end
  Note over Report: Assemble
  Shared-->>Report: JoinSections reads sections/*.md
  Report->>Report_agent: WriteFrame (body.md, audience, subject, title)
  Report_agent-->>Report: WriteFrame_rounds, conclusion, introduction
  Shared-->>Report: ComposeReport reads notes/*.md
  Note over Report: again: WriteFrame —failed→ WriteFrameStopped
  Report->>role_requester: FinalApproval: asks finalApproval
  role_requester-->>Report: answers finalApproval
  Note over Report: again: FinalApproval —changesAsked→ WriteSections
```

