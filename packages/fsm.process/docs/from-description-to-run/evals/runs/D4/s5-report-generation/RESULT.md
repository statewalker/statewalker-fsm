# RESULT

Verified: 2 process(es) compiled by the D compiler from `model.json` (1133 lines) into 32 files (5357 lines). 12 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Report, Section
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Report 29 pairs, 13 covering routes; Section 11 pairs, 6 covering routes; 6 ms)
cases: ok (14 table leaves, 4394 cases, 11 from cases.json; 250 ms)
  paths-needed: 18 crossings, 14 covered, 4 no path checks; keep 3 of 14 paths: incomplete, match-sections-sections-found, real-approved
  NEEDED      Report: parameter heading of Section (WriteSections → Section/Publish): no path checks it where it is used
  NEEDED      Section: var remainingNotes (Review → Publish): no path checks it where it is used
  NEEDED      Section: var reviewNotes (Review → Draft): no path checks it where it is used
  NEEDED      Section: file section.md (Draft → Review, Publish): no path checks it where it is used
PASS       abandoned (abandoned)
PASS       approve-outline-abandoned (abandoned)
PASS       approve-outline-outline-sent-back (approved)
PASS       approved (approved)
PASS       check-failed (checkFailed)
PASS       failed (failed)
PASS       final-approval-abandoned (abandoned)
PASS       frame-revised (approved)
PASS       match-sections-sections-found (approved)
PASS       propose-outline-revised (approved)
PASS       section-fix-rounds (approved)
PASS       write-sections-child-failed (childFailed)
  unproved  Report: 9 of 29 pair(s) no path's trace takes, each on a covering route: Brief:reask, CountQuestions:tooManyQuestions, ApproveOutline:reask, WriteSections:sectionMissing, RecordFailure:incomplete, Assemble/Frame:failed, FinalApproval:reask, Assemble/Frame:checkFailed, MatchSections:sectionUnknown
  unproved  Section: 5 of 11 pair(s) no path's trace takes, each on a covering route: Draft:revise, Review:revise, Review:failed, Draft:checkFailed, Review:checkFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Report/RecordFailure: failureRecorded → the end incomplete: sent as incomplete
EVENT   Section/Draft: failed → the end notDrafted: sent as notDrafted
EVENT   Section/Draft: checkFailed → the end notDrafted: sent as notDrafted
EVENT   Section/Review: failed → the end notReviewed: sent as notReviewed
EVENT   Section/Review: checkFailed → the end notReviewed: sent as notReviewed
```

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `approved` | `approved` | the shortest route to the end `approved` |
| `abandoned` | `abandoned` | the shortest route to the end `abandoned` |
| `incomplete` | `incomplete` | the shortest route to the end `incomplete` (speculative) |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `approve-outline-outline-sent-back` | `approved` | `ApproveOutline` sends `outlineSentBack` back to `ProposeOutline` twice, the second round with the same answers |
| `match-sections-sections-found` | `approved` | `MatchSections` sends `sectionsFound` back to `WriteSections` twice, the second round with the same answers |
| `propose-outline-revised` | `approved` | `ProposeOutline`'s check sends a malformed answer back once |
| `frame-revised` | `approved` | `Frame`'s check sends a malformed answer back once |
| `approve-outline-abandoned` | `abandoned` | `ApproveOutline` sends `abandoned` |
| `write-sections-child-failed` | `childFailed` | `WriteSections` sends `childFailed` (speculative) |
| `final-approval-abandoned` | `abandoned` | `FinalApproval` sends `abandoned` |
| `section-fix-rounds` | `approved` | in each Section, loop `fixRounds` taken 2 time(s), then `acceptedAsIs`, on the route of `approved` (speculative) |

Speculative paths dropped after the run (a child's own route, a child stopping short or failing: the replay does not follow children, so such a path is kept only when it passes):

```
incomplete: NOT ENDED  incomplete (expected incomplete; waits on nothing: Report/FinalApproval)
```

Notes:
- no writer of questions before it is read
- incomplete: Section's agents play their default rows
- no writer of namedSections before it is read
- path count-questions-too-many-questions dropped: not realizable by the generated data (CountQuestions sends questionsCounted, not tooManyQuestions)
- path match-sections-section-unknown dropped: not realizable by the generated data (MatchSections sends sectionsFound, not sectionUnknown)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `section-not-written` | What happens when a section cannot be written (its writer or reviewer gives no usable answer after several tries)? | The run stops as incomplete, with no report. This is a fault outcome, separate from 'approved' and 'abandoned'; it should say which section failed and why. The report must answer every question and is assembled only 'When every section is accepted', so a report missing a section should not be delivered. The text gives the requester a cancel choice only 'at the outline or at the final approval', so no new decision point is added. A section that was drafted and is still criticised after two rounds of fixes is not this case: it is 'accepted as it is', with the notes kept. | assume | Report's end incomplete, reached from WriteSections (sectionMissing) through RecordFailure, which writes incomplete.md; Section's ends notDrafted and notReviewed say why |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- Cancelling at the brief also ends the report abandoned: The source names cancelling only at the outline and the final approval; abandoned is its only end that is not the goal. (source: "abandoned when the requester cancels")
- A brief with more than maxQuestions questions is asked again: The source gives the limit, not what happens past it. (source: "up to eight questions")
- A request for changes naming a section the report does not have is asked again: Only sections of the outline can be written again. (source: "asks for changes to named sections")
- A section written again starts from its current text and gets two new rounds of fixes; the introduction and the conclusion are written again at each assembly: The section goes through the whole of step 3 again, and the report through step 4. (source: "only those sections go through step 3 again before the report is assembled again")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Report/ProposeOutline` | assistant | normal | medium | `outlined` |
| `Report/Frame` | assistant | normal | medium | `framed` |
| `Section/Draft` | writer | normal | medium | `drafted` |
| `Section/Review` | reviewer | normal | medium | `sectionPassed`, `fixesNeeded` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1133 lines of JSON; 2 process(es), 14 leaves (4 agent), 17 states with composites;
- library: 32 generated files, 5357 lines; 13 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Report
sequenceDiagram
  participant Report as Report
  actor Person
  participant Report_agent as Report agent
  participant Shared as Run's shared data
  participant Section as Section
  participant Section_agent as Section agent
  Report->>Person: Brief: asks brief
  Person-->>Report: answers brief
  Report->>Report_agent: ProposeOutline (audience, outlineComments, questions, sections, subject, title)
  Report_agent-->>Report: ProposeOutline_rounds, sections, title
  Report->>Person: ApproveOutline: asks approveOutline
  Person-->>Report: answers approveOutline
  Shared-->>Report: WriteSections reads sections/*.md
  loop each item of vars.sections
    Report->>+Section: WriteSections spawns Section (heading, question, points, reportTitle, subject, audience, changes, currentText)
      Section->>Section_agent: Draft (section.md, audience, changes, currentText, heading, points, question, reportTitle, reviewNotes, subject)
      Section_agent-->>Section: section.md, Draft_rounds
      Section->>Section_agent: Review (section.md, audience, fixRounds, heading, points)
      Section_agent-->>Section: Review_rounds, fixRounds, remainingNotes, reviewNotes
      Section->>Shared: Publish writes sections/*.md
      Section->>Shared: Publish writes notes/*.md
      Note over Section: again: Review —acceptedAsIs→ Publish
      Note over Section: again: Review —fixesNeeded→ Draft
    Section-->>-Report: checkFailed | failed | accepted (WriteSections joins)
  end
  Note over Report: Assemble
  Shared-->>Report: JoinSections reads sections/*.md
  Report->>Report_agent: Frame (conclusion.md, introduction.md, sections.md, audience, subject, title)
  Report_agent-->>Report: conclusion.md, introduction.md, Frame_rounds
  Shared-->>Report: Compose reads notes/*.md
  Report->>Person: FinalApproval: asks finalApproval
  Person-->>Report: answers finalApproval
  Note over Report: again: CountQuestions —tooManyQuestions→ Brief
  Note over Report: again: ApproveOutline —outlineSentBack→ ProposeOutline
  Note over Report: again: MatchSections —sectionUnknown→ FinalApproval
  Note over Report: again: MatchSections —sectionsFound→ WriteSections
```

