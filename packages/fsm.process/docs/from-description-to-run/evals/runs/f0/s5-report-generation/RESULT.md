# RESULT

Verified: 2 process(es) compiled by the Formalize3 compiler from `model.json` (1615 lines) into 38 files (7191 lines). 17 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Report, Section
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Report 29 pairs, 12 covering routes; Section 17 pairs, 9 covering routes; 7 ms)
cases: ok (17 table leaves, 3838 cases, 13 from cases.json; 594 ms)
  paths-needed: 21 crossings, 19 covered, 2 no path checks; keep 2 of 18 paths: find-sections-sections-found, real-approved
  NEEDED      Section: var stage (Draft, Review → Retry): no path checks it where it is used
  NEEDED      Section: var reviewNotes (Review → Draft): no path checks it where it is used
  branches: 8 decision branches, 8 taken by a path
PASS       abandoned (abandoned)
PASS       approve-outline-abandoned (abandoned)
PASS       approve-outline-outline-sent-back (approved)
PASS       approved (approved)
PASS       check-failed (checkFailed)
PASS       count-questions-too-many-questions-once (approved)
PASS       failed (failed)
PASS       final-approval-abandoned (abandoned)
PASS       find-sections-section-unknown (approved)
PASS       find-sections-sections-found (approved)
PASS       propose-outline-revised (approved)
PASS       section-failed (sectionFailed)
PASS       section-retry-retry-draft-twice (approved)
PASS       section-retry-retry-review-twice (approved)
PASS       section-retry-review-given-up (approved)
PASS       section-review-accepted-as-is (approved)
PASS       section-review-fixes-needed-twice (approved)
  unproved  Report: 6 of 29 pair(s) no path's trace takes, each on a covering route: Brief:reask, ApproveOutline:reask, Sections:childFailed, Assemble/Frame:failed, FinalApproval:reask, Assemble/Frame:checkFailed
  unproved  Section: 4 of 17 pair(s) no path's trace takes, each on a covering route: Writing/Draft:checkFailed, Writing/Draft:failed, Writing/Review:checkFailed, Writing/Review:failed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
PHASE   Report/Outline: dissolved into its parent: it shares 1 cell(s) inside while 7 cross it (a composite groups states that share cells)
EVENT   Section/PublishUnreviewed: acceptedUnreviewed → the end accepted: sent as accepted
```

## Findings

- owner `loop-exhausted:Section.loops.draftRetries.exhausted`: after 2 rounds of Retry:retryDraft, the model sends draftGivenUp to RecordFailure; the source does not say: is that right?
- owner `loop-exhausted:Section.loops.reviewRetries.exhausted`: after 2 rounds of Retry:retryReview, the model sends reviewGivenUp to PublishUnreviewed; the source does not say: is that right?

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `approved` | `approved` | the shortest route to the end `approved` |
| `abandoned` | `abandoned` | the shortest route to the end `abandoned` |
| `section-failed` | `sectionFailed` | the shortest route to the end `sectionFailed` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `count-questions-too-many-questions-once` | `approved` | `CountQuestions` sends `tooManyQuestions` back to `Brief` once |
| `approve-outline-outline-sent-back` | `approved` | `ApproveOutline` sends `outlineSentBack` back to `ProposeOutline` twice, the second round with the same answers |
| `find-sections-sections-found` | `approved` | `FindSections` sends `sectionsFound` back to `Sections` twice, the second round with the same answers |
| `find-sections-section-unknown` | `approved` | `FindSections` sends `sectionUnknown` back to `FinalApproval` twice, the second round with the same answers |
| `propose-outline-revised` | `approved` | the check sends a malformed answer back once: `ProposeOutline`, `Frame` |
| `approve-outline-abandoned` | `abandoned` | `ApproveOutline` sends `abandoned`, declined |
| `final-approval-abandoned` | `abandoned` | `FinalApproval` sends `abandoned`, declined |
| `section-review-accepted-as-is` | `approved` | one Section: loop `fixRounds` spent, `Review` sends `acceptedAsIs`, on the route of `approved` |
| `section-retry-review-given-up` | `approved` | one Section: loop `reviewRetries` spent, `Retry` sends `reviewGivenUp`, on the route of `approved` |
| `section-review-fixes-needed-twice` | `approved` | one Section: loop `fixRounds` taken twice, then left, on the route of `approved` |
| `section-retry-retry-draft-twice` | `approved` | one Section: loop `draftRetries` taken twice, then left, on the route of `approved` |
| `section-retry-retry-review-twice` | `approved` | one Section: loop `reviewRetries` taken twice, then left, on the route of `approved` |

Notes:
- path sections-child-failed dropped: not realizable by the generated data (Sections: Section has no agent on its way to fail)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `cancelAtBrief` | The source lets the requester cancel at the outline or at the final approval. Where does the report end when the requester gives up at the brief? | It ends abandoned, as at the outline. The text names only the outline and final approval, but in practice a requester who gives up at the brief has cancelled the report, and it needs no separate end. | fact | Report/Brief: the declined answer goes to the end abandoned |
| `child-failure:Report/Sections.next.childFailed` | when one Section child fails, what happens to the others and to Report? Today the whole run fails | One failing section does not cancel the others. The failing writer or reviewer step is retried a few times (say up to 3 attempts) while the other sections carry on to acceptance. If it still fails, Report does not assemble: it ends in a failed end of its own, distinct from approved and abandoned, keeping the finished sections and naming the one that failed. | assume | Section/Retry with the loops draftRetries and reviewRetries; for the writer Section/RecordFailure and the end notWritten, then Report/Sections (sectionMissing, childFailed) to Report/KeepFinished, incomplete.md and the end sectionFailed; for the reviewer the later answer on reviewRetries stands instead |
| `sectionMissing` | What happens when a section's writer or reviewer keeps failing, so the section is never accepted? | The run stops there, in an end of its own, after a few retries of the failing step. The text assembles only "When every section is accepted", so a report missing a section (which would leave one of the requester's questions unanswered) must not be assembled, and rewriting from the start could repeat the failure indefinitely. | assume | Report/Sections: sectionMissing goes to Report/KeepFinished and the end sectionFailed, never to Assemble; the loops draftRetries and reviewRetries bound the retries; a reviewer's failure follows the later answer on reviewRetries instead |
| `loop-exhausted:Section.loops.draftRetries.exhausted` | after 2 rounds of Retry:retryDraft, the model sends draftGivenUp to RecordFailure; the source does not say: is that right? | Yes. Try up to 3 times in all; if the writer still produces no draft, record the failure and surface it to the requester or process owner. Do not assemble the report with that section missing or empty, and do not treat the failure as approval or as the requester cancelling. The text does not cover this. These retries are for technical failures and are separate from the two rounds of reviewer fixes. | assume | Section/Retry with the loop draftRetries (apart from fixRounds) to Section/RecordFailure and the end notWritten; Report/KeepFinished names the section in incomplete.md, which the end sectionFailed gives the requester |
| `loop-exhausted:Section.loops.reviewRetries.exhausted` | after 2 rounds of Retry:retryReview, the model sends reviewGivenUp to RecordFailure; the source does not say: is that right? | No, not as a failure. Try up to 3 times in all; if the reviewer still gives no verdict, accept the current draft as it is, with a note beside it that it (or its last revision) was not reviewed, keeping any earlier reviewer notes so they appear in the appendix. I prefer this because the text already lets a section through with open notes and the requester still gives final approval, so a usable draft should not be lost to a reviewer fault. | assume | Section/Retry with the loop reviewRetries to Section/PublishUnreviewed and the end accepted; Report/Compose lists its note in the appendix |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- A brief holds at least one question; one with more than maxQuestions goes back to the requester.: The outline has one section per question, and the source gives only the upper limit. (source: "up to eight questions the report must answer")
- The requester names sections by the ids shown in the form; an id not in the outline reopens the form.: The source does not say how sections are named, and a name matching none would redo nothing. (source: "changes to named sections")
- A section written again starts from its last accepted text and the requester's changes, and has two new rounds of fixes.: The section goes through the whole of step 3 again. (source: "only those sections go through step 3 again")
- The introduction and the conclusion are written anew each time the report is assembled.: Assembling includes writing them, and the changed sections may alter what they say. (source: "before the report is assembled again")
- The appendix is left out when no reviewer notes remain.: There is nothing to list. (source: "Remaining reviewer notes are listed in an appendix")
- A writer or reviewer who breaks down, says it cannot do the work, or returns an unusable result has used one of its three tries for that section.: The owner allows up to 3 tries in all and does not tell these failures apart. (source: "After two rounds of fixes the section is accepted as it is")
- A writer who keeps failing on a revision fails the section, although an earlier draft exists.: The owner records a writer's failure and accepts a draft as it is only for a reviewer's; the earlier draft has faults the reviewer listed. (source: "the writer revises")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Report/ProposeOutline` | assistant | normal | medium | `outlined` |
| `Report/Frame` | assistant | normal | medium | `framed` |
| `Section/Draft` | writer | normal | medium | `drafted`, `notDrafted` |
| `Section/Review` | reviewer | normal | medium | `passed`, `fixesNeeded`, `noVerdict` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1615 lines of JSON; 2 process(es), 17 leaves (4 agent), 21 states with composites;
- library: 38 generated files, 7191 lines; 17 generated paths.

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
  Report->>Report_agent: ProposeOutline (audience, outlineComments, questions, sections, subject, title)
  Report_agent-->>Report: ProposeOutline_rounds, sections, title
  Report->>role_requester: ApproveOutline: asks approveOutline
  role_requester-->>Report: answers approveOutline
  Shared-->>Report: Sections reads sections/*.md
  loop each item of vars.sections
    Report->>+Section: Sections spawns Section (id, heading, question, points, subject, audience, changes, previous)
      Note over Section: Writing
      Section->>Section_agent: Draft (section.md, audience, changes, heading, id, points, previous, question, reviewNotes, subject)
      Section_agent-->>Section: section.md, Draft_rounds, problem, stage
      Section->>Section_agent: Review (audience, changes, fixRounds, heading, points)
      Section_agent-->>Section: Review_rounds, fixRounds, remainingNotes, reviewNotes, stage
      Section->>Shared: PublishUnreviewed writes sections/*.md
      Section->>Shared: PublishUnreviewed writes notes/*.md
      Note over Section: again: Draft —checkFailed→ Retry
      Note over Section: again: Draft —failed→ Retry
      Note over Section: again: Review —fixesNeeded→ Draft
      Note over Section: again: Review —noVerdict→ Retry
      Note over Section: again: Review —checkFailed→ Retry
      Note over Section: again: Review —failed→ Retry
      Note over Section: again: Retry —retryReview→ Review
      Note over Section: again: Retry —retryDraft→ Draft
      Section->>Shared: Publish writes sections/*.md
      Section->>Shared: Publish writes notes/*.md
      Section->>Shared: RecordFailure writes failed/*.md
      Note over Section: again: Writing —acceptedAsIs→ Publish
    Section-->>-Report: accepted | notWritten (Sections joins)
  end
  Note over Report: Assemble
  Shared-->>Report: JoinSections reads sections/*.md
  Report->>Report_agent: Frame (body.md, conclusion.md, introduction.md, audience, subject, title)
  Report_agent-->>Report: conclusion.md, introduction.md, Frame_rounds
  Shared-->>Report: Compose reads notes/*.md
  Shared-->>Report: KeepFinished reads failed/*.md
  Shared-->>Report: KeepFinished reads sections/*.md
  Report->>role_requester: FinalApproval: asks finalApproval
  role_requester-->>Report: answers finalApproval
  Note over Report: again: CountQuestions —tooManyQuestions→ Brief
  Note over Report: again: ApproveOutline —outlineSentBack→ ProposeOutline
  Note over Report: again: Sections —childFailed→ KeepFinished
  Note over Report: again: FindSections —sectionsFound→ Sections
  Note over Report: again: FindSections —sectionUnknown→ FinalApproval
```

