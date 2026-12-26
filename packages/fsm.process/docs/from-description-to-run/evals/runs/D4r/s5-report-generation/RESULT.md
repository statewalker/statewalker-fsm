# RESULT

Verified: 2 process(es) compiled by the D compiler from `model.json` (1071 lines) into 33 files (5494 lines). 13 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Report, Section
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Report 28 pairs, 11 covering routes; Section 11 pairs, 6 covering routes; 9 ms)
cases: ok (13 table leaves, 3932 cases, 11 from cases.json; 259 ms)
  paths-needed: 17 crossings, 13 covered, 4 no path checks; keep 2 of 15 paths: named-sections-sections-named, real-approved
  NEEDED      Report: parameter id of Section (Sections → Section/Publish): no path checks it where it is used
  NEEDED      Section: var remainingNotes (Review → Publish): no path checks it where it is used
  NEEDED      Section: var reviewNotes (Review → Draft): no path checks it where it is used
  NEEDED      Section: file section.md (Draft → Review, Publish): no path checks it where it is used
PASS       abandoned (abandoned)
PASS       approved (approved)
PASS       failed (failed)
PASS       final-approval-abandoned (abandoned)
PASS       frame-revised (approved)
PASS       named-sections-section-unknown (approved)
PASS       named-sections-sections-named (approved)
PASS       outline-approval-abandoned (abandoned)
PASS       outline-approval-outline-sent-back (approved)
PASS       outline-revised (approved)
PASS       question-count-too-many-questions (approved)
PASS       section-fix-rounds (approved)
PASS       sections-child-failed (childFailed)
  unproved  Report: 7 of 28 pair(s) no path's trace takes, each on a covering route: Brief:reask, OutlineApproval:reask, Sections:checkFailed, Outline:checkFailed, Assembly/Frame:failed, FinalApproval:reask, Assembly/Frame:checkFailed
  unproved  Section: 5 of 11 pair(s) no path's trace takes, each on a covering route: Draft:revise, Review:revise, Review:failed, Draft:checkFailed, Review:checkFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Report/Sections: sectionMissing → the end checkFailed: sent as checkFailed
```

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `approved` | `approved` | the shortest route to the end `approved` |
| `abandoned` | `abandoned` | the shortest route to the end `abandoned` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` (speculative) |
| `failed` | `failed` | the shortest route to the end `failed` |
| `question-count-too-many-questions` | `approved` | `QuestionCount` sends `tooManyQuestions` back to `Brief` twice, the second round with the same answers |
| `outline-approval-outline-sent-back` | `approved` | `OutlineApproval` sends `outlineSentBack` back to `Outline` twice, the second round with the same answers |
| `named-sections-sections-named` | `approved` | `NamedSections` sends `sectionsNamed` back to `Sections` twice, the second round with the same answers |
| `named-sections-section-unknown` | `approved` | `NamedSections` sends `sectionUnknown` back to `FinalApproval` twice, the second round with the same answers |
| `outline-revised` | `approved` | `Outline`'s check sends a malformed answer back once |
| `frame-revised` | `approved` | `Frame`'s check sends a malformed answer back once |
| `outline-approval-abandoned` | `abandoned` | `OutlineApproval` sends `abandoned` |
| `sections-child-failed` | `childFailed` | `Sections` sends `childFailed` (speculative) |
| `final-approval-abandoned` | `abandoned` | `FinalApproval` sends `abandoned` |
| `section-fix-rounds` | `approved` | in each Section, loop `fixRounds` taken 2 time(s), then `acceptedAsIs`, on the route of `approved` (speculative) |

Speculative paths dropped after the run (a child's own route, a child stopping short or failing: the replay does not follow children, so such a path is kept only when it passes):

```
check-failed: NOT ENDED  check-failed (expected checkFailed; waits on nothing: Report/FinalApproval)
```

Notes:
- check-failed: Section's agents play their default rows

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `section-missing` | What happens when a section's writer or reviewer keeps returning unusable work, so the section is never accepted? | The run stops as failed (checkFailed), with no report. This applies only when a writer or reviewer produces nothing usable, after whatever ordinary retry is normal for a failed agent call. A reviewer repeatedly asking for fixes is not this case: after two rounds of fixes the section is accepted as it is, with the remaining notes kept. Reason: the report must answer the requester's questions, one section each, and is assembled only "when every section is accepted", so leaving a section out would break that. The text does not describe this technical failure, and it is not the requester's "abandoned" outcome. | assume | Report/Sections: sectionMissing ends the run checkFailed; Section/Draft and Section/Review retry a malformed answer up to the default rounds; Section's fixRounds loop accepts the section as it is after two rounds of fixes, with its notes kept. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- Cancelling at the brief also ends the report abandoned: The source names cancelling only at the outline and the final approval; abandoned is its only non-success end. (source: "abandoned when the requester cancels")
- A brief needs at least one question: The outline has one section per question, so none would leave the report empty. (source: "up to eight questions")
- A section written again after a change request gets two new rounds of fixes, and its new remaining notes replace the old: The source sends it through step 3 again, whole. (source: "only those sections go through step 3 again")
- A named section that is not in the outline sends the form back to the requester: Only sections of the report can be written again. (source: "named sections")
- The introduction and the conclusion are written again at each assembly: The report is assembled again from changed sections, which they present. (source: "before the report is assembled again")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Report/Outline` | assistant | normal | medium | `outlined` |
| `Report/Frame` | assistant | normal | medium | `framed` |
| `Section/Draft` | writer | normal | medium | `drafted` |
| `Section/Review` | reviewer | normal | medium | `accepted`, `fixesNeeded` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1071 lines of JSON; 2 process(es), 13 leaves (4 agent), 16 states with composites;
- library: 33 generated files, 5494 lines; 14 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Report
sequenceDiagram
  participant Report as Report
  actor Person
  participant Report_agent as Report agent
  participant Section as Section
  participant Section_agent as Section agent
  participant Shared as Run's shared data
  Report->>Person: Brief: asks brief
  Person-->>Report: answers brief
  Report->>Report_agent: Outline (audience, outlineComments, questions, sections, subject, title)
  Report_agent-->>Report: Outline_rounds, sections, title
  Report->>Person: OutlineApproval: asks outlineApproval
  Person-->>Report: answers outlineApproval
  loop each item of vars.sections
    Report->>+Section: Sections spawns Section (id, heading, question, bullets, subject, audience, title, changes, currentReport)
      Section->>Section_agent: Draft (section.md, audience, bullets, changes, currentReport, heading, question, reviewNotes, subject, title)
      Section_agent-->>Section: section.md, Draft_rounds
      Section->>Section_agent: Review (section.md, audience, bullets, changes, fixRounds, heading)
      Section_agent-->>Section: Review_rounds, fixRounds, remainingNotes, reviewNotes
      Section->>Shared: Publish writes sections/*.md
      Section->>Shared: Publish writes notes/*.md
      Note over Section: again: Review —acceptedAsIs→ Publish
      Note over Section: again: Review —fixesNeeded→ Draft
    Section-->>-Report: checkFailed | failed | accepted (Sections joins)
  end
  Note over Report: Assembly
  Shared-->>Report: JoinSections reads sections/*.md
  Report->>Report_agent: Frame (body.md, conclusion.md, introduction.md, audience, subject, title)
  Report_agent-->>Report: conclusion.md, introduction.md, Frame_rounds
  Shared-->>Report: Assemble reads notes/*.md
  Report->>Person: FinalApproval: asks finalApproval
  Person-->>Report: answers finalApproval
  Note over Report: again: QuestionCount —tooManyQuestions→ Brief
  Note over Report: again: OutlineApproval —outlineSentBack→ Outline
  Note over Report: again: NamedSections —sectionsNamed→ Sections
  Note over Report: again: NamedSections —sectionUnknown→ FinalApproval
```

