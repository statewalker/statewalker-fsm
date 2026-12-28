# RESULT

Verified with stand-ins, no real agent tried: 2 process(es) compiled by the Formalize3 compiler from `model.json` (1198 lines) into 38 files (7637 lines). 17 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Report, Section
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Report 24 pairs, 11 covering routes; Section 12 pairs, 5 covering routes; 5 ms)
cases: ok (12 table leaves, 2163 cases, 5 from cases.json; 336 ms)
  paths-needed: 16 crossings, 16 covered, 0 no path checks; keep 2 of 18 paths: real-approved, section-review-accepted-as-is
  branches: 0 decision branches, 0 taken by a path
PASS       abandoned (abandoned)
PASS       approve-outline-abandoned (abandoned)
PASS       approve-outline-outline-sent-back-asked-again (approved)
PASS       approve-outline-outline-sent-back (approved)
PASS       approved (approved)
PASS       check-failed (checkFailed)
PASS       failed (failed)
PASS       final-approval-abandoned (abandoned)
PASS       final-approval-changes-asked-asked-again (approved)
PASS       final-approval-changes-asked (approved)
PASS       propose-outline-revised (approved)
PASS       section-draft-revise (approved)
PASS       section-end-could-not-work-could-not-work-elsewhere (unwritten)
PASS       section-review-accepted-as-is (approved)
PASS       section-review-fixes-needed-twice (approved)
PASS       section-review-revise (approved)
PASS       unwritten (unwritten)
  unproved  Report: 3 of 24 pair(s) no path's trace takes, each on a covering route: Sections:childFailed, Assemble/Frame:failed, Assemble/Frame:checkFailed
  unproved  Section: 2 of 12 pair(s) no path's trace takes, each on a covering route: Review:failed, Review:checkFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Report/Sections: sectionMissing → the end unwritten: sent as unwritten
EVENT   Section/Publish: published → the end accepted: sent as accepted
```

## Findings

None is open.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `approved` | `approved` | the shortest route to the end `approved` |
| `abandoned` | `abandoned` | the shortest route to the end `abandoned` |
| `unwritten` | `unwritten` | the shortest route to the end `unwritten` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `approve-outline-outline-sent-back` | `approved` | `ApproveOutline` sends `outlineSentBack` back to `ProposeOutline` twice, the second round with the same answers |
| `final-approval-changes-asked` | `approved` | `FinalApproval` sends `changesAsked` back to `Sections` twice, the second round with the same answers |
| `propose-outline-revised` | `approved` | the check sends a malformed answer back once: `ProposeOutline`, `Frame` |
| `approve-outline-abandoned` | `abandoned` | `ApproveOutline` sends `abandoned`, declined |
| `final-approval-abandoned` | `abandoned` | `FinalApproval` sends `abandoned`, declined |
| `section-review-accepted-as-is` | `approved` | one Section: loop `fixRounds` spent, `Review` sends `acceptedAsIs`, on the route of `approved` |
| `section-review-fixes-needed-twice` | `approved` | one Section: loop `fixRounds` taken twice, on the route of `approved` |
| `section-end-could-not-work-could-not-work-elsewhere` | `unwritten` | one Section: `EndCouldNotWork` sends `couldNotWork`, on the route of `unwritten` |
| `section-draft-revise` | `approved` | one Section: the check sends `Draft`'s malformed answer back once, on the route of `approved` |
| `section-review-revise` | `approved` | one Section: the check sends `Review`'s malformed answer back once, on the route of `approved` |
| `approve-outline-outline-sent-back-asked-again` | `approved` | `ApproveOutline` sends `outlineSentBack` back to `ProposeOutline` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `Brief`, `ApproveOutline` (speculative) |
| `final-approval-changes-asked-asked-again` | `approved` | `FinalApproval` sends `changesAsked` back to `Sections` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `FinalApproval` (speculative) |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `changesElsewhere` | What happens when, at the final approval, the requester wants a change outside the sections (the title, the introduction, the conclusion or the outline itself)? | Only sections can be named; the introduction and conclusion are rewritten at each assembly. The text says the requester "approves the report or asks for changes to named sections; only those sections go through step 3 again before the report is assembled again", and step 4 has the assistant write the introduction and conclusion as part of assembly. The title and outline were already approved at step 2. | fact | Report/FinalApproval: changesAsked accepts only headings of the outline's sections and goes to Sections, which skips the others; then Assemble runs again, Frame included. |
| `sectionFailed` | What happens when a section cannot be written at all (its writer or reviewer fails)? | The run stops at an end of its own, unwritten, with no report. This is preferred because assembly happens only "When every section is accepted" and each section answers one of the requester's questions, so a report missing one would not meet the brief. As ordinary practice rather than text, a passing failure of a writer or reviewer can be retried before giving up. | assume | Report/Sections: sectionMissing and childFailed go to the end unwritten, which has no outputs. An answer of the writer or reviewer that fails its check is sent back, up to the default 3 calls, before the section gives up; an agent that cannot work at all is not called again. |
| `briefCancelled` | Where does the report end when the requester gives up at the brief, before any outline? | Abandoned, as at the outline. The text names only cancellation at the outline or final approval, but giving up at the brief is the same thing (the requester withdrawing), so it needs no separate end. | assume | Report/Brief: the declined answer goes to the end abandoned. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- A brief holds at least one question: The outline has one section per question, so without a question there is no report. (source: "up to eight questions the report must answer")
- The requester names sections by heading and gives one text of changes for all of them: The source does not say how sections are named; headings are what the requester sees in the report. (source: "asks for changes to named sections")
- A section written again starts from its accepted text, has two new rounds of fixes, and its new notes replace the old ones: It goes through the whole of step 3 again. (source: "only those sections go through step 3 again")
- The appendix is left out when no notes remain: There is nothing to list. (source: "Remaining reviewer notes are listed in an appendix")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Report/ProposeOutline` | assistant | normal | medium | `outlined` |
| `Report/Frame` | assistant | normal | medium | `framed` |
| `Section/Draft` | writer | normal | medium | `drafted` |
| `Section/Review` | reviewer | normal | medium | `passed`, `fixesNeeded` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1198 lines of JSON; 2 process(es), 12 leaves (4 agent), 16 states with composites;
- library: 38 generated files, 7637 lines; 17 generated paths.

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
  Note over Report: again: ApproveOutline —outlineSentBack→ ProposeOutline
  Shared-->>Report: Sections reads sections/*.md
  loop each item of vars.sections
    Report->>+Section: Sections spawns Section (heading, question, points, subject, audience, changes, previous)
      Section->>Section_agent: Draft (section.md, audience, changes, heading, points, previous, question, reviewNotes, sentDraft, subject)
      Section_agent-->>Section: section.md, Draft_rounds, sentDraft
      Section->>Section_agent: Review (section.md, audience, changes, fixRounds, heading, points)
      Section_agent-->>Section: Review_rounds, fixRounds, remainingNotes, reviewNotes
      Section->>Shared: Publish writes sections/*.md
      Section->>Shared: Publish writes notes/*.md
      Note over Section: again: Review —acceptedAsIs→ Publish
      Note over Section: again: Review —fixesNeeded→ Draft
      Note over Section: again: Review —failed→ EndCouldNotWork
    Section-->>-Report: checkFailed | accepted | couldNotWork (Sections joins)
  end
  Note over Report: Assemble
  Shared-->>Report: JoinSections reads sections/*.md
  Report->>Report_agent: Frame (body.md, conclusion.md, introduction.md, audience, sentFrame, sentFrame2, subject, title)
  Report_agent-->>Report: conclusion.md, introduction.md, Frame_rounds, sentFrame, sentFrame2
  Shared-->>Report: Compose reads notes/*.md
  Report->>role_requester: FinalApproval: asks finalApproval
  role_requester-->>Report: answers finalApproval
  Note over Report: again: FinalApproval —changesAsked→ Sections
```

