# RESULT

Verified: 2 process(es) compiled by the D compiler from `model.json` (1353 lines) into 31 files (6734 lines). 11 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Report, Section
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Report 26 pairs, 11 covering routes; Section 11 pairs, 6 covering routes; 6 ms)
cases: ok (12 table leaves, 6938 cases, 11 from cases.json; 528 ms)
  paths-needed: 17 crossings, 13 covered, 4 no path checks; keep 2 of 13 paths: find-sections-sections-found, real-approved
  NEEDED      Report: parameter id of Section (WriteSections → Section/Publish): no path checks it where it is used
  NEEDED      Section: var remainingNotes (Review → Publish): no path checks it where it is used
  NEEDED      Section: var reviewNotes (Review → Draft): no path checks it where it is used
  NEEDED      Section: file section.md (Draft → Review, Publish): no path checks it where it is used
PASS       abandoned (abandoned)
PASS       approve-outline-outline-sent-back (approved)
PASS       approved (approved)
PASS       brief-brief-withheld (approved)
PASS       failed (failed)
PASS       final-approval-abandoned (abandoned)
PASS       find-sections-sections-found (approved)
PASS       frame-revised (approved)
PASS       propose-outline-revised (approved)
PASS       section-fix-rounds (approved)
PASS       write-sections-child-failed (childFailed)
  unproved  Report: 8 of 26 pair(s) no path's trace takes, each on a covering route: Brief:reask, ApproveOutline:reask, WriteSections:checkFailed, ProposeOutline:checkFailed, Assembly/Frame:failed, FinalApproval:reask, Assembly/Frame:checkFailed, FindSections:sectionUnknown
  unproved  Section: 5 of 11 pair(s) no path's trace takes, each on a covering route: Draft:revise, Review:revise, Review:failed, Draft:checkFailed, Review:checkFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Report/ApproveOutline: cancelled → the end abandoned: sent as abandoned
EVENT   Report/WriteSections: sectionMissing → the end checkFailed: sent as checkFailed
EVENT   Report/FinalApproval: reportApproved → the end approved: sent as approved
EVENT   Report/FinalApproval: cancelled → the end abandoned: sent as abandoned
EVENT   Section/Publish: published → the end accepted: sent as accepted
```

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `approved` | `approved` | the shortest route to the end `approved` |
| `abandoned` | `abandoned` | the shortest route to the end `abandoned` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` (speculative) |
| `failed` | `failed` | the shortest route to the end `failed` |
| `brief-brief-withheld` | `approved` | `Brief` sends `briefWithheld` back to `Brief` twice, the second round with the same answers |
| `approve-outline-outline-sent-back` | `approved` | `ApproveOutline` sends `outlineSentBack` back to `ProposeOutline` twice, the second round with the same answers |
| `find-sections-sections-found` | `approved` | `FindSections` sends `sectionsFound` back to `WriteSections` twice, the second round with the same answers |
| `propose-outline-revised` | `approved` | `ProposeOutline`'s check sends a malformed answer back once |
| `frame-revised` | `approved` | `Frame`'s check sends a malformed answer back once |
| `write-sections-child-failed` | `childFailed` | `WriteSections` sends `childFailed` (speculative) |
| `final-approval-abandoned` | `abandoned` | `FinalApproval` sends `abandoned` |
| `section-fix-rounds` | `approved` | in each Section, loop `fixRounds` taken 2 time(s), then `acceptedAsIs`, on the route of `approved` (speculative) |

Speculative paths dropped after the run (a child's own route, a child stopping short or failing: the replay does not follow children, so such a path is kept only when it passes):

```
check-failed: NOT ENDED  check-failed (expected checkFailed; waits on nothing: Report/FinalApproval)
```

Notes:
- check-failed: Section's agents play their default rows
- no writer of namedSections before it is read
- path find-sections-section-unknown dropped: not realizable by the generated data (FindSections sends sectionsFound, not sectionUnknown)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `briefCancel` | Where does the run end when the requester cancels while giving the brief? | The brief cannot be cancelled. The text names only two places to cancel ("abandoned when the requester cancels at the outline or at the final approval"). A requester who does not want the report can leave the brief unsent, or cancel at the outline, before any section is written, so another cancel point is not needed. | assume | Report/Brief: declining the form (briefWithheld) asks for the brief again; abandoned is reached only from ApproveOutline and FinalApproval |
| `sectionFailure` | What happens when a section's writer or reviewer cannot do its work at all (a failure, not a review with fixes)? | The run fails. The report needs "one section per question" and is assembled only "When every section is accepted", so leaving a section out would leave one of the requester's questions unanswered. As ordinary practice, not something the text says, retry a transient failure a limited number of times before failing the run. A failure is not a cancellation, so do not record it as abandoned. | assume | Report/WriteSections: sectionMissing ends the run checkFailed, never abandoned, after the agent steps' default 3 calls; an agent that cannot work fails the run |
| `reworkRounds` | Does a section sent back at the final approval get two new rounds of fixes? | Yes, two new rounds. The text says that for named sections "only those sections go through step 3 again", and step 3 is the whole cycle of draft, review and up to two rounds of fixes ("After two rounds of fixes the section is accepted as it is"). The requester's requested changes should be given to the writer and reviewer of those sections. | fact | Report/FindSections to WriteSections starts a new Section run for each named section, so fixRounds counts anew; Draft and Review read changes |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- A requester declining the brief form is asked for the brief again: Every form can be declined, and the owner says the brief cannot be cancelled. (source: "The requester gives the subject")
- A section sent back at the final approval is revised from its accepted text, not written from nothing: The requester asks for changes to a text they have read. (source: "asks for changes to named sections")
- The introduction and the conclusion are written again at each assembly: The sections they speak of have changed. (source: "before the report is assembled again")
- A name matching no section sends the requester back to the final approval form: Otherwise the report would be assembled again unchanged. (source: "asks for changes to named sections")
- The changes are one text given to each named section's writer: A form has a fixed set of fields, and the number of sections varies. (source: "asks for changes to named sections")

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

- model: 1353 lines of JSON; 2 process(es), 12 leaves (4 agent), 15 states with composites;
- library: 31 generated files, 6734 lines; 12 generated paths.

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
    Report->>+Section: WriteSections spawns Section (id, heading, question, points, subject, audience, changes, previous)
      Section->>Section_agent: Draft (section.md, reviewNotes)
      Section_agent-->>Section: section.md, Draft_rounds
      Section->>Section_agent: Review (section.md, fixRounds)
      Section_agent-->>Section: Review_rounds, fixRounds, remainingNotes, reviewNotes
      Section->>Shared: Publish writes sections/*.md
      Section->>Shared: Publish writes notes/*.md
      Note over Section: again: Review —acceptedAsIs→ Publish
      Note over Section: again: Review —fixesNeeded→ Draft
    Section-->>-Report: checkFailed | failed | accepted (WriteSections joins)
  end
  Note over Report: Assembly
  Shared-->>Report: JoinSections reads sections/*.md
  Report->>Report_agent: Frame (body.md, conclusion.md, introduction.md, audience, questions, subject, title)
  Report_agent-->>Report: conclusion.md, introduction.md, Frame_rounds
  Shared-->>Report: Compose reads notes/*.md
  Report->>Person: FinalApproval: asks finalApproval
  Person-->>Report: answers finalApproval
  Note over Report: again: ApproveOutline —outlineSentBack→ ProposeOutline
  Note over Report: again: FindSections —sectionUnknown→ FinalApproval
  Note over Report: again: FindSections —sectionsFound→ WriteSections
```

