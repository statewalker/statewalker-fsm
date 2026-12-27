# RESULT

Verified: 2 process(es) compiled by the Formalize3 compiler from `model.json` (1272 lines) into 36 files (5937 lines). 15 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Report, Section
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Report 28 pairs, 11 covering routes; Section 11 pairs, 6 covering routes; 6 ms)
cases: ok (13 table leaves, 926 cases, 11 from cases.json; 181 ms)
  paths-needed: 15 crossings, 14 covered, 1 no path checks; keep 2 of 16 paths: match-sections-sections-named, real-approved
  NEEDED      Section: var reviewNotes (Review → Draft): no path checks it where it is used
  branches: 4 decision branches, 4 taken by a path
PASS       abandoned (abandoned)
PASS       approve-outline-abandoned (abandoned)
PASS       approve-outline-outline-sent-back (approved)
PASS       approve-report-abandoned (abandoned)
PASS       approved (approved)
PASS       check-failed (checkFailed)
PASS       count-questions-too-many-questions-once (approved)
PASS       failed (failed)
PASS       match-sections-section-unknown (approved)
PASS       match-sections-sections-named (approved)
PASS       propose-outline-revised (approved)
PASS       section-review-accepted-as-is (approved)
PASS       section-review-fixes-needed-twice (approved)
PASS       write-sections-child-failed (childFailed)
PASS       write-sections-failed (failed)
  unproved  Report: 5 of 28 pair(s) no path's trace takes, each on a covering route: GiveBrief:reask, Outline/ApproveOutline:reask, Assemble/WriteFrame:failed, ApproveReport:reask, Assemble/WriteFrame:checkFailed
  unproved  Section: 3 of 11 pair(s) no path's trace takes, each on a covering route: Review:revise, Review:failed, Review:checkFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Report/WriteSections: sectionMissing → the end failed: sent as failed
```

## Findings

- owner `child-failure:Report/WriteSections.next.childFailed`: when one Section child fails, what happens to the others and to Report? Today the whole run fails

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `approved` | `approved` | the shortest route to the end `approved` |
| `abandoned` | `abandoned` | the shortest route to the end `abandoned` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `count-questions-too-many-questions-once` | `approved` | `CountQuestions` sends `tooManyQuestions` back to `GiveBrief` once |
| `approve-outline-outline-sent-back` | `approved` | `ApproveOutline` sends `outlineSentBack` back to `ProposeOutline` twice, the second round with the same answers |
| `match-sections-sections-named` | `approved` | `MatchSections` sends `sectionsNamed` back to `WriteSections` twice, the second round with the same answers |
| `match-sections-section-unknown` | `approved` | `MatchSections` sends `sectionUnknown` back to `ApproveReport` twice, the second round with the same answers |
| `propose-outline-revised` | `approved` | the check sends a malformed answer back once: `ProposeOutline`, `WriteFrame` |
| `approve-outline-abandoned` | `abandoned` | `ApproveOutline` sends `abandoned`, declined |
| `write-sections-failed` | `failed` | `WriteSections` sends `failed` |
| `write-sections-child-failed` | `childFailed` | `WriteSections` sends `childFailed` (speculative) |
| `approve-report-abandoned` | `abandoned` | `ApproveReport` sends `abandoned`, declined |
| `section-review-accepted-as-is` | `approved` | one Section: loop `fixRounds` spent, `Review` sends `acceptedAsIs`, on the route of `approved` |
| `section-review-fixes-needed-twice` | `approved` | one Section: loop `fixRounds` taken twice, then left, on the route of `approved` |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `redoRounds` | When the requester asks for changes to a section, does it get two new rounds of fixes, or does the count go on from the first time? | Two new rounds each time it goes through step 3. The text says "only those sections go through step 3 again", and step 3 includes its own limit: "After two rounds of fixes the section is accepted as it is". | fact | Section.loops.fixRounds (bound 2): Report/WriteSections starts a new Section run for each section named, so its count starts again. |
| `child-failure:Report/WriteSections.next.childFailed` | when one Section child fails, what happens to the others and to Report? Today the whole run fails | Keep today's behaviour: if a Section fails for good, the whole Report run stops as failed and the other sections still in progress are stopped. The text assembles only "When every section is accepted", so a report with a missing section should not be produced. Ordinary practice (not in the text) is to retry a transient writer or reviewer error a few times before treating it as a failure. | assume | Report/WriteSections: childFailed is left unrouted, so the engine fails the run; no step retries a transient error (see assumptions). |
| `sectionFails` | What happens when a section cannot be written at all, because its writer or reviewer fails? | The run stops as failed. The report has one section per question and is assembled only "When every section is accepted", so leaving a section out would silently drop one of the requester's questions. A failure is not the same as "abandoned", which the text reserves for the requester cancelling. | assume | Report/WriteSections: sectionMissing goes to failed, and an unrouted childFailed fails the run; neither reaches Assemble or abandoned. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- A requester who declines to give the brief abandons the report.: The source names cancelling only at the outline and the final approval; abandoned is its one end without a report. (source: "abandoned when the requester cancels")
- A brief with more than maxQuestions questions goes back to the requester.: The source sets the limit but not what happens above it; only the requester can choose which questions to drop. (source: "up to eight questions")
- A change that names no section of the report goes back to the requester.: Changes are asked for named sections, and only those are written again. (source: "asks for changes to named sections")
- A section sent through step 3 again is revised from its accepted text, and its new remaining notes replace the old ones.: The requester asks for changes to a text they have read, not for a new one. (source: "only those sections go through step 3 again")
- The introduction and the conclusion are written again each time the report is assembled.: They speak of the sections, which have changed. (source: "before the report is assembled again")
- The appendix is left out when no reviewer notes remain.: There is nothing to list. (source: "Remaining reviewer notes are listed in an appendix")
- A transient writer or reviewer error is not retried by a step of the model; an answer that fails its check is sent back to the agent, at most three calls.: The owner names retrying as ordinary practice, not in the text; the source asks for no such step. (source: "When every section is accepted")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Report/ProposeOutline` | assistant | normal | medium | `proposed` |
| `Report/WriteFrame` | assistant | normal | medium | `frameWritten` |
| `Section/Draft` | writer | normal | medium | `drafted` |
| `Section/Review` | reviewer | normal | medium | `passed`, `fixesNeeded` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1272 lines of JSON; 2 process(es), 13 leaves (4 agent), 17 states with composites;
- library: 36 generated files, 5937 lines; 15 generated paths.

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
  Report->>role_requester: GiveBrief: asks giveBrief
  role_requester-->>Report: answers giveBrief
  Note over Report: Outline
  Report->>Report_agent: ProposeOutline (audience, outlineComments, questions, sections, subject, title)
  Report_agent-->>Report: ProposeOutline_rounds, sections, title
  Report->>role_requester: ApproveOutline: asks approveOutline
  role_requester-->>Report: answers approveOutline
  Note over Report: again: ApproveOutline —outlineSentBack→ ProposeOutline
  Shared-->>Report: WriteSections reads sections/*.md
  loop each item of vars.sections
    Report->>+Section: WriteSections spawns Section (id, heading, question, bullets, subject, audience, changes, previousText)
      Section->>Section_agent: Draft (section.md, audience, bullets, changes, heading, previousText, question, reviewNotes, subject)
      Section_agent-->>Section: section.md, Draft_rounds
      Section->>Section_agent: Review (section.md, audience, bullets, changes, fixRounds, heading)
      Section_agent-->>Section: Review_rounds, fixRounds, remainingNotes, reviewNotes
      Section->>Shared: Publish writes sections/*.md
      Section->>Shared: Publish writes notes/*.md
      Note over Section: again: Review —acceptedAsIs→ Publish
      Note over Section: again: Review —fixesNeeded→ Draft
    Section-->>-Report: checkFailed | failed | accepted (WriteSections joins)
  end
  Note over Report: Assemble
  Shared-->>Report: JoinSections reads sections/*.md
  Report->>Report_agent: WriteFrame (conclusion.md, introduction.md, sections.md, audience, title)
  Report_agent-->>Report: conclusion.md, introduction.md, WriteFrame_rounds
  Shared-->>Report: ComposeReport reads notes/*.md
  Report->>role_requester: ApproveReport: asks approveReport
  role_requester-->>Report: answers approveReport
  Note over Report: again: CountQuestions —tooManyQuestions→ GiveBrief
  Note over Report: again: MatchSections —sectionsNamed→ WriteSections
  Note over Report: again: MatchSections —sectionUnknown→ ApproveReport
```

