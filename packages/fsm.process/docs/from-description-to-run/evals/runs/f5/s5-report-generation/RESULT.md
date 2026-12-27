# RESULT

Verified with stand-ins, no real agent tried: 2 process(es) compiled by the Formalize3 compiler from `model.json` (1324 lines) into 41 files (7230 lines). 20 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Report, Section
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Report 24 pairs, 11 covering routes; Section 16 pairs, 7 covering routes; 6 ms)
cases: ok (14 table leaves, 1853 cases, 9 from cases.json; 216 ms)
  paths-needed: 16 crossings, 15 covered, 1 no path checks; keep 2 of 21 paths: final-approval-changes-asked-asked-again, real-approved
  NEEDED      Section: var reviewNotes (Review → Draft): no path checks it where it is used
  branches: 4 decision branches, 4 taken by a path
PASS       abandoned (abandoned)
PASS       approve-outline-sent-back-asked-again (approved)
PASS       approve-outline-sent-back (approved)
PASS       approved (approved)
PASS       brief-brief-not-given (approved)
PASS       check-failed (checkFailed)
PASS       failed (failed)
PASS       final-approval-abandoned (abandoned)
PASS       final-approval-changes-asked-asked-again (approved)
PASS       final-approval-changes-asked (approved)
PASS       propose-outline-revised (approved)
PASS       section-draft-revise (approved)
PASS       section-end-section-failed-section-failed-elsewhere (sectionFailed)
PASS       section-retry-draft-retry-draft-twice (approved)
PASS       section-retry-draft-section-failed-elsewhere (sectionFailed)
PASS       section-retry-review-retry-review-twice (approved)
PASS       section-retry-review-section-failed-elsewhere (sectionFailed)
PASS       section-review-accepted-as-is (approved)
PASS       section-review-fixes-needed-twice (approved)
PASS       section-review-revise (approved)
  unproved  Report: 3 of 24 pair(s) no path's trace takes, each on a covering route: Sections:childFailed, Assembly/WriteFrame:failed, Assembly/WriteFrame:checkFailed
  unproved  Section: 1 of 16 pair(s) no path's trace takes, each on a covering route: Writing/Review:checkFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Report/Sections: sectionMissing → the end sectionFailed: sent as sectionFailed
EVENT   Section/RetryDraft: draftFailed → the end sectionFailed: sent as sectionFailed
EVENT   Section/RetryReview: reviewFailed → the end sectionFailed: sent as sectionFailed
```

## Findings

- owner `child-failure:Report/Sections.next.childFailed`: when one Section child fails, what happens to the others and to Report? Today the whole run fails

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `approved` | `approved` | the shortest route to the end `approved` |
| `abandoned` | `abandoned` | the shortest route to the end `abandoned` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `brief-brief-not-given` | `approved` | `Brief` sends `briefNotGiven` back to `Brief` twice, the second round with the same answers |
| `approve-outline-sent-back` | `approved` | `ApproveOutline` sends `sentBack` back to `ProposeOutline` twice, the second round with the same answers |
| `final-approval-changes-asked` | `approved` | `FinalApproval` sends `changesAsked` back to `Sections` twice, the second round with the same answers |
| `propose-outline-revised` | `approved` | the check sends a malformed answer back once: `ProposeOutline`, `WriteFrame` |
| `final-approval-abandoned` | `abandoned` | `FinalApproval` sends `abandoned`, declined |
| `section-review-accepted-as-is` | `approved` | one Section: loop `fixRounds` spent, `Review` sends `acceptedAsIs`, on the route of `approved` |
| `section-review-fixes-needed-twice` | `approved` | one Section: loop `fixRounds` taken twice, on the route of `approved` |
| `section-retry-draft-retry-draft-twice` | `approved` | one Section: `RetryDraft` sends `retryDraft` back to `Draft` twice, on the route of `approved` |
| `section-retry-review-retry-review-twice` | `approved` | one Section: `RetryReview` sends `retryReview` back to `Review` twice, on the route of `approved` |
| `section-retry-draft-section-failed-elsewhere` | `sectionFailed` | one Section: `RetryDraft` sends `sectionFailed`, on the route of `section-failed` |
| `section-retry-review-section-failed-elsewhere` | `sectionFailed` | one Section: `RetryReview` sends `sectionFailed`, on the route of `section-failed` |
| `section-end-section-failed-section-failed-elsewhere` | `sectionFailed` | one Section: `EndSectionFailed` sends `sectionFailed`, on the route of `section-failed` |
| `section-draft-revise` | `approved` | one Section: the check sends `Draft`'s malformed answer back once, on the route of `approved` |
| `section-review-revise` | `approved` | one Section: the check sends `Review`'s malformed answer back once, on the route of `approved` |
| `approve-outline-sent-back-asked-again` | `approved` | `ApproveOutline` sends `sentBack` back to `ProposeOutline` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `Brief`, `ApproveOutline` (speculative) |
| `final-approval-changes-asked-asked-again` | `approved` | `FinalApproval` sends `changesAsked` back to `Sections` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `FinalApproval` (speculative) |

Notes:
- path section-failed dropped: not realizable by the generated data (Sections: Section has no end outside the join)
- path section-failed-none dropped: not realizable by the generated data (Sections: Section has no end outside the join)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `briefCancel` | The source lets the requester cancel at the outline and at the final approval. Where does a requester who gives up at the brief go? | The brief cannot be cancelled. The text names only two places where the report can be abandoned: "abandoned when the requester cancels at the outline or at the final approval". A requester who gives up before submitting the brief has simply not started a report. One who gives up after submitting it can cancel when the outline is presented. | fact | Report/Brief: turning the form down asks for the brief again; only ApproveOutline and FinalApproval lead to abandoned. |
| `child-failure:Report/Sections.next.childFailed` | when one Section child fails, what happens to the others and to Report? Today the whole run fails | One section failing should not stop or discard the others: let them finish and keep their results. Retry the failed writer or reviewer step a couple of times. If it still fails, the Report run may fail, but it must not assemble a report with a missing or unreviewed section, because the text says "When every section is accepted, the sections are joined". The text says nothing about failures, so this is an assumption based on common practice. | assume | Section: failed writer or reviewer steps go to RetryDraft / RetryReview (two retries each), then the end sectionFailed; Report/Sections waits for every section to stop, then routes sectionMissing to the end sectionFailed, never to Assembly. |
| `redoRounds` | When a section goes through step 3 again after the final approval, does it get two new rounds of fixes? | Yes, two new rounds each time. The named sections "go through step 3 again", and step 3 as a whole includes up to two rounds of fixes before a section is accepted as it is. | fact | Section loop fixRounds: each redo starts a new Section run, which counts from zero. |
| `otherChanges` | At the final approval, may the requester also ask for changes outside the sections (the title, the introduction, the conclusion, the outline)? | No, only changes to named sections. The text says the requester "approves the report or asks for changes to named sections; only those sections go through step 3 again before the report is assembled again". | fact | Report/FinalApproval: changesAsked needs the ids of listed sections, and Sections skips the others. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- The brief holds at least one question.: The outline has one section per question: without a question there is no report to write. (source: "up to eight questions the report must answer")
- The assistant writes the introduction and the conclusion again each time the report is assembled again.: They must agree with the changed sections. (source: "before the report is assembled again")
- The appendix is left out when no reviewer notes remain.: There is nothing to list. (source: "Remaining reviewer notes are listed in an appendix")
- A section written again starts from its earlier text and the requester's changes.: The source asks for changes to the section, not for a new one. (source: "asks for changes to named sections")
- A writer or reviewer step that fails is retried twice; a malformed answer is sent back within its three calls. If it still fails, the section ends sectionFailed, the other sections keep their results, and the report ends sectionFailed without being assembled.: The source says nothing about failures; the owner assumes this from common practice. (source: "When every section is accepted, the sections are joined")
- When the assistant's outline, introduction or conclusion keeps failing its check, the run ends checkFailed.: The source names no way on for it, and abandoned is only for a requester who cancels. (source: "The assistant proposes an outline")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Report/ProposeOutline` | assistant | normal | medium | `proposed` |
| `Report/WriteFrame` | assistant | normal | medium | `framed` |
| `Section/Draft` | writer | normal | medium | `drafted` |
| `Section/Review` | reviewer | normal | medium | `reviewAccepted`, `fixesNeeded` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1324 lines of JSON; 2 process(es), 14 leaves (4 agent), 19 states with composites;
- library: 41 generated files, 7230 lines; 20 generated paths.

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
  Report->>Report_agent: ProposeOutline (audience, outlineComments, questions, reportTitle, sections, subject)
  Report_agent-->>Report: ProposeOutline_rounds, reportTitle, sections
  Report->>role_requester: ApproveOutline: asks approveOutline
  role_requester-->>Report: answers approveOutline
  Note over Report: again: ApproveOutline —sentBack→ ProposeOutline
  Shared-->>Report: Sections reads sections/*.md
  loop each item of vars.sections
    Report->>+Section: Sections spawns Section (id, heading, question, points, subject, audience, changeRequest, previousText)
      Note over Section: Writing
      Section->>Section_agent: Draft (section.md, audience, changeRequest, heading, points, previousText, question, reviewNotes, sentDraft, subject)
      Section_agent-->>Section: section.md, Draft_rounds, sentDraft
      Section->>Section_agent: Review (section.md, audience, changeRequest, fixRounds, heading, points)
      Section_agent-->>Section: Review_rounds, fixRounds, remainingNotes, reviewNotes
      Note over Section: again: Review —fixesNeeded→ Draft
      Note over Section: again: Review —checkFailed→ EndSectionFailed
      Note over Section: again: RetryDraft —retryDraft→ Draft
      Note over Section: again: RetryReview —retryReview→ Review
      Section->>Shared: Publish writes sections/*.md
      Section->>Shared: Publish writes notes/*.md
      Note over Section: again: Writing —acceptedAsIs→ Publish
    Section-->>-Report: accepted | sectionFailed (Sections joins)
  end
  Note over Report: Assembly
  Shared-->>Report: JoinSections reads sections/*.md
  Report->>Report_agent: WriteFrame (body.md, audience, reportTitle, subject)
  Report_agent-->>Report: WriteFrame_rounds, conclusion, introduction
  Shared-->>Report: Assemble reads notes/*.md
  Report->>role_requester: FinalApproval: asks finalApproval
  role_requester-->>Report: answers finalApproval
  Note over Report: again: FinalApproval —changesAsked→ Sections
```

