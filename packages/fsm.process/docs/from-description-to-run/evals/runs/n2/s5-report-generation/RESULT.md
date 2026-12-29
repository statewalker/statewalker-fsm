# RESULT

Verified with stand-ins, no real agent tried: 2 process(es) compiled by the Formalize3 compiler from `model.json` (1729 lines) into 45 files (11316 lines). 24 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Report, Section
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Report 29 pairs, 9 covering routes; Section 14 pairs, 4 covering routes; 10 ms)
cases: ok (18 table leaves, 6828 cases, 12 from cases.json; 1 events produced only with route data; 747 ms)
  paths-needed: 21 crossings, 21 covered, 0 no path checks; keep 4 of 25 paths: frame-failed, propose-outline-check-failed, real-approved, section-review-accepted-as-is
  branches: 0 decision branches, 0 taken by a path
PASS       abandoned (abandoned)
PASS       approve-outline-cancelled-2 (abandoned)
PASS       approve-outline-cancelled (abandoned)
PASS       approve-outline-sent-back-asked-again (approved)
PASS       approve-outline-sent-back (approved)
PASS       approved (approved)
PASS       final-approval-cancelled-2 (abandoned)
PASS       final-approval-cancelled (abandoned)
PASS       final-approval-frame-changes-asked (approved)
PASS       final-approval-section-changes-asked-asked-again (approved)
PASS       final-approval-section-changes-asked-sets-2 (approved)
PASS       final-approval-section-changes-asked-sets (approved)
PASS       final-approval-section-changes-asked (approved)
PASS       frame-failed (workStopped)
PASS       frame-stopped (workStopped)
PASS       propose-outline-check-failed (workStopped)
PASS       propose-outline-failed (workStopped)
PASS       propose-outline-revised (approved)
PASS       section-draft-revise (approved)
PASS       section-draft-stopped-draft-stopped-elsewhere (workStopped)
PASS       section-review-accepted-as-is (approved)
PASS       section-review-fixes-needed-twice (approved)
PASS       section-review-revise (approved)
PASS       section-review-stopped-review-stopped-elsewhere (workStopped)
  unproved  Report: 2 of 29 pair(s) no path's trace takes, each on a covering route: Sections:childFailed, SectionsChildFailed:sectionsChildFailed
  unproved  Section: 2 of 14 pair(s) no path's trace takes, each on a covering route: Writing/Draft:checkFailed, Writing/Review:checkFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
COVER   Report/SectionsChildFailed: no generated path sends sectionsChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
EVENT   Report/Brief: cancelled → the end abandoned: sent as abandoned
EVENT   Report/ApproveOutline: cancelled → the end abandoned: sent as abandoned
EVENT   Report/FinalApproval: reportApproved → the end approved: sent as approved
EVENT   Report/FinalApproval: cancelled → the end abandoned: sent as abandoned
EVENT   Report/Tell: told → the end workStopped: sent as workStopped
EVENT   Section/Publish: published → the end accepted: sent as accepted
EVENT   Section/TellStop: stopNoted → the end notWritten: sent as notWritten
```

## Acceptance criteria nothing proves

None: each has a check, a judge or a person (MAPPING.md).

## Review

Three readers who did not write the library read the source and every process as generated, each following one kind of thread to its end: what people say (words), what is promised or bounded (bounds), what the work finds or makes (results).

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | bounds | 0 | 1 | 0 |
| 1 | results | 1 | 1 | 0 |
| 1 | words | 0 | 0 | 0 |
| 2 | results | 0 | 0 | 0 |

Sent to the writer:

- medium `Section/Writing`: When Draft or Review fails its check through all its rounds (e.g. section.md keeps lacking the heading, or the reviewer keeps returning fixesNeeded with no notes), checkFailed leaves Section without reaching EndCouldNotWork, on an end Section does not declare. Report then cannot take sectionStopped and can only leave by ["Sections","childFailed",""], which skips Tell, so no stopped.md records what stopped or what is done. The same failure in Outline or Frame, and a `failed` writer or reviewer, do get stopped.md. Suggested: Route Draft's and Review's checkFailed to EndCouldNotWork, so Section ends couldNotWork and Report goes through Tell; also route childFailed to Tell with stopped set.

Open, each worth an issue:

- medium `Report/Sections`: `["Sections","childFailed",""]` leaves the process directly. If a section's run fails, Report ends on an undeclared `childFailed` event: `stopped` is never set, Tell is skipped and no stopped.md is written, so the requester is not told where the work stands. The contract promises that a run which is neither approved nor cancelled leaves stopped.md saying what stopped it. (it says: "The report ends approved, or abandoned when the requester cancels at the outline or at the final approval.") Suggested: Route `childFailed` to Tell through a step or event that sets `stopped` (for example "Sections: a section's run failed"), so that it ends as `workStopped`.
- low `Report/Tell`: When a section is not accepted, stopped.md says only that "a section was not accepted", and then that the report is not assembled or holds the last assembled version. It names neither the failed section nor those already accepted or rewritten in this round, whose texts and reviewer notes stay in shared data and reach no result the requester gets. Suggested: Have sectionStopped name the sections that failed, and have Tell list the accepted ones and include their texts and remaining notes in stopped.md.

## Findings

- untested `cover:Report/SectionsChildFailed`: no generated path sends sectionsChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `approved` | `approved` | the shortest route to the end `approved` |
| `abandoned` | `abandoned` | the shortest route to the end `abandoned` |
| `approve-outline-sent-back` | `approved` | `ApproveOutline` sends `sentBack` back to `ProposeOutline` twice, the second round with the same answers |
| `final-approval-section-changes-asked` | `approved` | `FinalApproval` sends `sectionChangesAsked` back to `Sections` twice, the second round with the same answers |
| `final-approval-frame-changes-asked` | `approved` | `FinalApproval` sends `frameChangesAsked` back to `Join` twice, the second round with the same answers |
| `frame-stopped` | `workStopped` | `FrameStopped` sends `frameStopped` back to `Tell` once |
| `propose-outline-revised` | `approved` | the check sends a malformed answer back once: `ProposeOutline`, `Frame` |
| `propose-outline-check-failed` | `workStopped` | `ProposeOutline` sends `checkFailed` |
| `propose-outline-failed` | `workStopped` | `ProposeOutline` sends `failed` |
| `approve-outline-cancelled` | `abandoned` | `ApproveOutline` sends `abandoned` (`cancelled`) |
| `approve-outline-cancelled-2` | `abandoned` | `ApproveOutline` sends `abandoned` (`cancelled`), declined |
| `frame-failed` | `workStopped` | `Frame` sends `failed` |
| `final-approval-cancelled` | `abandoned` | `FinalApproval` sends `abandoned` (`cancelled`) |
| `final-approval-cancelled-2` | `abandoned` | `FinalApproval` sends `abandoned` (`cancelled`), declined |
| `final-approval-section-changes-asked-sets` | `approved` | `FinalApproval` sets `frameChanges` where `has(answer.frameChanges)` |
| `final-approval-section-changes-asked-sets-2` | `approved` | `FinalApproval` sets `frameChanges` where not `has(answer.frameChanges)` |
| `section-review-accepted-as-is` | `approved` | one Section: loop `fixRounds` spent, `Review` sends `acceptedAsIs`, on the route of `approved` |
| `section-review-fixes-needed-twice` | `approved` | one Section: loop `fixRounds` taken twice, on the route of `approved` |
| `section-draft-stopped-draft-stopped-elsewhere` | `workStopped` | one Section: `DraftStopped` sends `draftStopped`, on the route of `work-stopped` |
| `section-review-stopped-review-stopped-elsewhere` | `workStopped` | one Section: `ReviewStopped` sends `reviewStopped`, on the route of `work-stopped` |
| `section-draft-revise` | `approved` | one Section: the check sends `Draft`'s malformed answer back once, on the route of `approved` |
| `section-review-revise` | `approved` | one Section: the check sends `Review`'s malformed answer back once, on the route of `approved` |
| `approve-outline-sent-back-asked-again` | `approved` | `ApproveOutline` sends `sentBack` back to `ProposeOutline` twice, the second round with the same answers; asked again first (a needed answer left blank): `Brief`, `ApproveOutline` (speculative) |
| `final-approval-section-changes-asked-asked-again` | `approved` | `FinalApproval` sends `sectionChangesAsked` back to `Sections` twice, the second round with the same answers; asked again first (a needed answer left blank): `FinalApproval` (speculative) |

Notes:
- path work-stopped dropped: not realizable by the generated data (Sections: Section has no end outside the join)
- path work-stopped-none dropped: not realizable by the generated data (Sections: Section has no end outside the join)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `i1` | At the final approval the requester asks for changes to section 3, which already used its two rounds of fixes the first time. When it goes through step 3 again, does it start afresh, and what is it checked against? | Yes, it starts afresh. The writer revises the existing section (not a redraft from nothing) using the requester's comments, and the reviewer checks it against its bullet points, the audience and those comments, with a new allowance of two rounds of fixes. Its old reviewer notes are replaced by any that remain this time; other sections and their notes are untouched. The text says these sections "go through step 3 again"; checking against the requester's comments is practice, not text. | fact | Sections.skipIf spares the sections not named; a new Section child gets current and changes, counts fixRounds from zero, and Publish replaces the section's notes. |
| `i2` | At the final approval the requester is happy with every section but wants the introduction or the conclusion changed. Where does the report go? | Straight back to assembly: the assistant rewrites the introduction or conclusion using the comments, no section goes through step 3, and the report returns for final approval. The text says the introduction and conclusion are "written by the assistant" at assembly and that only named sections go through step 3 again. Accepting comments on them is practice, not text, since the requester approves the whole report. | fact | FinalApproval.frameChangesAsked goes to Assembly, where Frame reads frameChanges. |
| `i3` | At the final approval the requester wants a section added, dropped or moved, so the approved outline no longer fits. May the report go back to the outline? | No. The outline stays fixed once approved. Final approval accepts changes to existing sections, the introduction or the conclusion only; for a different structure the requester cancels and starts a new report. I accept this because the text offers only "changes to named sections" at this stage and gives no route back to the outline. | assume | FinalApproval has no route to Outline, accepts only numbers of existing sections, and its message says so. |
| `i4` | The requester has asked for changes at the final approval three times and asks again. Is there a limit on these rounds? | No limit: the rounds go on until the requester approves or cancels. The text caps only reviewer fixes ("After two rounds of fixes"), and the report "ends approved, or abandoned when the requester cancels". | fact | No loop bound on FinalApproval; the only bound is fixRounds in Section. |
| `i5` | The outline or the finished report is waiting for the requester, who does not answer for weeks. What happens? | It keeps waiting, with no deadline. Silence is never taken as approval or cancellation, since the report ends only "approved, or abandoned when the requester cancels". | fact | ApproveOutline and FinalApproval have no deadline. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- A requester who turns the brief form down abandons the report: The source names no other end without a report. (source: "The requester gives the subject, the audience, and up to eight questions")
- The appendix is left out when no reviewer note remains: There is nothing to list in it. (source: "Remaining reviewer notes are listed in an appendix")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Report/ProposeOutline` | assistant | normal | medium | `proposed` |
| `Report/Frame` | assistant | normal | medium | `framed` |
| `Section/Draft` | writer | normal | medium | `drafted` |
| `Section/Review` | reviewer | normal | medium | `sectionAccepted`, `fixesNeeded` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1729 lines of JSON; 2 process(es), 18 leaves (4 agent), 23 states with composites;
- library: 45 generated files, 11316 lines; 24 generated paths.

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
  Report_agent-->>Report: ProposeOutline_rounds, acceptedSections, sections, title
  Report->>role_requester: ApproveOutline: asks approveOutline
  role_requester-->>Report: answers approveOutline
  Note over Report: again: ProposeOutline —failed→ ProposeOutlineStopped
  Note over Report: again: ApproveOutline —sentBack→ ProposeOutline
  Shared-->>Report: Sections reads sections/*.md
  loop each item of vars.sections
    Report->>+Section: Sections spawns Section (number, heading, question, points, subject, audience, title, changes, current)
      Note over Section: Writing
      Section->>Section_agent: Draft (section.md, audience, changes, current, heading, points, question, reviewNotes, sentDraft, subject, title)
      Section_agent-->>Section: section.md, Draft_rounds, sentDraft
      Section->>Section_agent: Review (section.md, audience, changes, fixRounds, points, question)
      Section_agent-->>Section: Review_rounds, fixRounds, remainingNotes, reviewNotes
      Note over Section: again: Draft —failed→ DraftStopped
      Note over Section: again: Review —fixesNeeded→ Draft
      Note over Section: again: Review —failed→ ReviewStopped
      Section->>Shared: Publish writes sections/*.md
      Section->>Shared: Publish writes notes/*.md
      Section->>Shared: TellStop writes stopped/*.md
      Note over Section: again: Writing —acceptedAsIs→ Publish
      Note over Section: again: Writing —reviewStopped→ TellStop
    Section-->>-Report: accepted | notWritten (Sections joins)
  end
  Shared-->>Report: Tell reads stopped/*.md
  Note over Report: Assembly
  Shared-->>Report: Join reads sections/*.md
  Report->>Report_agent: Frame (body.md, conclusion.md, introduction.md, audience, frameChanges, subject, title)
  Report_agent-->>Report: conclusion.md, introduction.md, Frame_rounds
  Shared-->>Report: Compose reads notes/*.md
  Note over Report: again: Frame —failed→ FrameStopped
  Report->>role_requester: FinalApproval: asks finalApproval
  role_requester-->>Report: answers finalApproval
  Note over Report: again: Sections —sectionStopped→ Tell
  Note over Report: again: Assembly —frameStopped→ Tell
  Note over Report: again: SectionsChildFailed —sectionsChildFailed→ Tell
  Note over Report: again: FinalApproval —sectionChangesAsked→ Sections
  Note over Report: again: FinalApproval —frameChangesAsked→ Assembly
```

