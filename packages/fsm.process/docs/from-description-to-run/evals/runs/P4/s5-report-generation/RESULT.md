# RESULT

Verified: 2 process(es) compiled by the D compiler from `model.json` (1172 lines) into 35 files (5516 lines). 13 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Report, Section
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Report 25 pairs, 12 covering routes; Section 11 pairs, 6 covering routes; 4 ms)
cases: ok (11 table leaves, 4893 cases, 6 from cases.json; 286 ms)
  paths-needed: 17 crossings, 12 covered, 5 no path checks; keep 2 of 15 paths: approve-report-changes-asked, real-approved
  NEEDED      Report: parameter id of Section (WriteSections → Section/Publish): no path checks it where it is used
  NEEDED      Report: parameter heading of Section (WriteSections → Section/Draft, Section/Publish): no path checks it where it is used
  NEEDED      Section: var draft (Draft → Review, Publish): no path checks it where it is used
  NEEDED      Section: var remainingNotes (Review → Publish): no path checks it where it is used
  NEEDED      Section: var reviewNotes (Review → Draft): no path checks it where it is used
  branches: 0 decision branches, 0 taken by a path
PASS       abandoned (abandoned)
PASS       approve-outline-abandoned (abandoned)
PASS       approve-outline-outline-sent-back (approved)
PASS       approve-report-abandoned (abandoned)
PASS       approve-report-changes-asked (approved)
PASS       approve-report-section-unknown (approved)
PASS       approved (approved)
PASS       failed (failed)
PASS       frame-revised (approved)
PASS       outline-revised (approved)
PASS       section-accepted (approved)
PASS       section-fix-rounds (approved)
PASS       write-sections-child-failed (childFailed)
  unproved  Report: 7 of 25 pair(s) no path's trace takes, each on a covering route: Brief:reask, ApproveOutline:reask, WriteSections:checkFailed, Outline:checkFailed, Assembling/Frame:failed, ApproveReport:reask, Assembling/Frame:checkFailed
  unproved  Section: 5 of 11 pair(s) no path's trace takes, each on a covering route: Writing/Draft:revise, Writing/Review:revise, Writing/Review:failed, Writing/Draft:checkFailed, Writing/Review:checkFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Report/Brief: cancelled → the end abandoned: sent as abandoned
EVENT   Report/ApproveOutline: cancelled → the end abandoned: sent as abandoned
EVENT   Report/WriteSections: sectionMissing → the end checkFailed: sent as checkFailed
EVENT   Report/WriteSections: childFailed → the end failed: sent as failed
EVENT   Report/ApproveReport: cancelled → the end abandoned: sent as abandoned
```

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `approved` | `approved` | the shortest route to the end `approved` |
| `abandoned` | `abandoned` | the shortest route to the end `abandoned` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` (speculative) |
| `failed` | `failed` | the shortest route to the end `failed` |
| `approve-outline-outline-sent-back` | `approved` | `ApproveOutline` sends `outlineSentBack` back to `Outline` twice, the second round with the same answers |
| `approve-report-changes-asked` | `approved` | `ApproveReport` sends `changesAsked` back to `WriteSections` twice, the second round with the same answers |
| `approve-report-section-unknown` | `approved` | `ApproveReport` sends `sectionUnknown` back to `ApproveReport` twice, the second round with the same answers |
| `outline-revised` | `approved` | `Outline`'s check sends a malformed answer back once |
| `frame-revised` | `approved` | `Frame`'s check sends a malformed answer back once |
| `approve-outline-abandoned` | `abandoned` | `ApproveOutline` sends `abandoned` |
| `write-sections-child-failed` | `childFailed` | `WriteSections` sends `childFailed` (speculative) |
| `approve-report-abandoned` | `abandoned` | `ApproveReport` sends `abandoned` |
| `section-fix-rounds` | `approved` | in each Section, loop `fixRounds` taken 2 time(s), then `acceptedAsIs`, on the route of `approved` (speculative) |
| `section-accepted` | `approved` | in each Section, loop `fixRounds` taken twice, then on, on the route of `approved` (speculative) |

Speculative paths dropped after the run (a child's own route, a child stopping short or failing: the replay does not follow children, so such a path is kept only when it passes):

```
check-failed: NOT ENDED  check-failed (expected checkFailed; waits on nothing: Report/ApproveReport)
```

Notes:
- check-failed: Section's agents play their default rows

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `section-cannot-be-written` | What happens when a section never comes back in usable form (its writer or reviewer keeps returning a malformed answer)? | The run stops as failed. A malformed answer may be retried a few times first (common practice, not in the text). The report is not assembled without the section: the text calls for "one section per question" and assembles only "When every section is accepted", so leaving one out would leave a question unanswered. | fact | Report.steps[WriteSections].next: sectionMissing goes to checkFailed and childFailed to failed, both stopping the run without a report; each agent step has the default 3 calls (rounds) first |
| `cancel-at-brief` | What happens when the requester gives up while filling in the brief, before any outline exists? | The report ends abandoned, as for a cancel at the outline. The text names only cancels at the outline and at final approval, but a requester who gives up before an outline exists plainly no longer wants the report, so asking for the brief again and again would serve no purpose. | assume | Report.steps[Brief].next.cancelled goes to the end abandoned |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- Changes at the final approval are one text for all the named sections; each writer makes those concerning its section: A form has flat fields, and the source does not say how changes are given. (source: "asks for changes to named sections")
- A change request naming no section of the report reopens the final approval: Without a named section there is nothing to send through step 3. (source: "only those sections go through step 3 again")
- The introduction and the conclusion are written again each time the report is assembled again: They rest on the sections, which have changed. (source: "before the report is assembled again")
- When one Section child fails, the whole run stops as failed; no report is assembled from the other sections: The owner's answer to section-cannot-be-written: leaving a section out would leave a question unanswered. (source: "When every section is accepted")
- A revised section identical to the previous draft is not refused by a check; the reviewer reads it again and lists what is still to fix: The source gives the judgement of a revision to the reviewer, and after two rounds accepts the section as it is with the remaining notes, so an unchanged revision still ends as the source says. (source: "the reviewer either accepts it or lists what to fix, and the writer revises")
- The generated paths do not check what a Section child hands on inside itself (id, heading, draft, reviewNotes, remainingNotes) in the final report: The path generator does not follow the children's data, so the model has no field to state it: each cell is written by its step's required outcome or rule and read by the next step, and the join waits for every section to be accepted. (source: "When every section is accepted")
- The route where a section never passes its check is kept, though its generated path was dropped: The owner's answer asks that the run stops as failed then; the dropped path is a speculative one, and its replay did not show this route working. (source: "When every section is accepted")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Report/Outline` | assistant | normal | medium | `outlined` |
| `Report/Frame` | assistant | normal | medium | `framed` |
| `Section/Draft` | writer | normal | medium | `drafted` |
| `Section/Review` | reviewer | normal | medium | `reviewAccepted`, `fixesNeeded` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1172 lines of JSON; 2 process(es), 11 leaves (4 agent), 15 states with composites;
- library: 35 generated files, 5516 lines; 14 generated paths.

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
  Report->>Report_agent: Outline (audience, outlineComments, questions, sections, subject, title)
  Report_agent-->>Report: Outline_rounds, sections, title
  Report->>role_requester: ApproveOutline: asks approveOutline
  role_requester-->>Report: answers approveOutline
  Shared-->>Report: WriteSections reads sections/*.md
  loop each item of vars.sections
    Report->>+Section: WriteSections spawns Section (id, heading, bullets, subject, audience, changes, currentReport)
      Note over Section: Writing
      Section->>Section_agent: Draft (audience, bullets, changes, currentReport, draft, heading, reviewNotes, subject)
      Section_agent-->>Section: Draft_rounds, draft
      Section->>Section_agent: Review (audience, bullets, changes, draft, fixRounds, heading)
      Section_agent-->>Section: Review_rounds, fixRounds, remainingNotes, reviewNotes
      Note over Section: again: Review —fixesNeeded→ Draft
      Section->>Shared: Publish writes sections/*.md
      Section->>Shared: Publish writes notes/*.md
      Note over Section: again: Writing —acceptedAsIs→ Publish
    Section-->>-Report: checkFailed | failed | accepted (WriteSections joins)
  end
  Note over Report: Assembling
  Shared-->>Report: JoinSections reads sections/*.md
  Report->>Report_agent: Frame (body.md, audience, questions, subject, title)
  Report_agent-->>Report: Frame_rounds, conclusion, introduction
  Shared-->>Report: Assemble reads notes/*.md
  Report->>role_requester: ApproveReport: asks approveReport
  role_requester-->>Report: answers approveReport
  Note over Report: again: ApproveOutline —outlineSentBack→ Outline
  Note over Report: again: ApproveReport —changesAsked→ WriteSections
```

