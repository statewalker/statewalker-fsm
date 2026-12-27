# RESULT

Verified with stand-ins, no real agent tried: 2 process(es) compiled by the Formalize3 compiler from `model.json` (1456 lines) into 41 files (7771 lines). 19 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Report, Section
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Report 31 pairs, 14 covering routes; Section 11 pairs, 6 covering routes; 6 ms)
cases: ok (14 table leaves, 1601 cases, 13 from cases.json; 215 ms)
  paths-needed: 18 crossings, 17 covered, 1 no path checks; keep 2 of 21 paths: match-sections-sections-found-asked-again, real-approved
  NEEDED      Section: var reviewNotes (Review → Draft): no path checks it where it is used
  branches: 4 decision branches, 4 taken by a path
PASS       abandoned (abandoned)
PASS       approve-outline-abandoned (abandoned)
PASS       approve-outline-sent-back-asked-again (approved)
PASS       approve-outline-sent-back (approved)
PASS       approve-report-abandoned (abandoned)
PASS       approved (approved)
PASS       ask-retry-abandoned-2 (abandoned)
PASS       ask-retry-abandoned (abandoned)
PASS       check-failed (checkFailed)
PASS       count-questions-too-many-questions (approved)
PASS       failed (failed)
PASS       match-sections-section-unknown (approved)
PASS       match-sections-sections-found-asked-again (approved)
PASS       match-sections-sections-found (approved)
PASS       propose-outline-revised (approved)
PASS       section-draft-revise (approved)
PASS       section-review-accepted-as-is (approved)
PASS       section-review-fixes-needed-twice (approved)
PASS       section-review-revise (approved)
  unproved  Report: 5 of 31 pair(s) no path's trace takes, each on a covering route: WriteSections:childFailed, AskRetry:retryAsked, AskRetry:reask, Assemble/Frame:failed, Assemble/Frame:checkFailed
  unproved  Section: 3 of 11 pair(s) no path's trace takes, each on a covering route: Write/Draft:failed, Write/Review:failed, Write/Review:checkFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Report/Brief: cancelled → the end abandoned: sent as abandoned
EVENT   Report/ApproveOutline: cancelled → the end abandoned: sent as abandoned
EVENT   Report/AskRetry: cancelled → the end abandoned: sent as abandoned
EVENT   Report/ApproveReport: reportApproved → the end approved: sent as approved
EVENT   Report/ApproveReport: cancelled → the end abandoned: sent as abandoned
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
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `count-questions-too-many-questions` | `approved` | `CountQuestions` sends `tooManyQuestions` back to `Brief` twice, the second round with the same answers |
| `approve-outline-sent-back` | `approved` | `ApproveOutline` sends `sentBack` back to `ProposeOutline` twice, the second round with the same answers |
| `match-sections-sections-found` | `approved` | `MatchSections` sends `sectionsFound` back to `WriteSections` twice, the second round with the same answers |
| `match-sections-section-unknown` | `approved` | `MatchSections` sends `sectionUnknown` back to `ApproveReport` twice, the second round with the same answers |
| `propose-outline-revised` | `approved` | the check sends a malformed answer back once: `ProposeOutline`, `Frame` |
| `approve-outline-abandoned` | `abandoned` | `ApproveOutline` sends `abandoned`, declined |
| `write-sections-child-failed` | `approved` | `WriteSections` sends `childFailed` (speculative) |
| `ask-retry-abandoned` | `abandoned` | `AskRetry` sends `abandoned` |
| `ask-retry-abandoned-2` | `abandoned` | `AskRetry` sends `abandoned`, declined |
| `approve-report-abandoned` | `abandoned` | `ApproveReport` sends `abandoned`, declined |
| `section-review-accepted-as-is` | `approved` | one Section: loop `fixRounds` spent, `Review` sends `acceptedAsIs`, on the route of `approved` |
| `section-review-fixes-needed-twice` | `approved` | one Section: loop `fixRounds` taken twice, on the route of `approved` |
| `section-draft-revise` | `approved` | one Section: the check sends `Draft`'s malformed answer back once, on the route of `approved` |
| `section-review-revise` | `approved` | one Section: the check sends `Review`'s malformed answer back once, on the route of `approved` |
| `approve-outline-sent-back-asked-again` | `approved` | `ApproveOutline` sends `sentBack` back to `ProposeOutline` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `Brief`, `ApproveOutline` (speculative) |
| `match-sections-sections-found-asked-again` | `approved` | `MatchSections` sends `sectionsFound` back to `WriteSections` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `ApproveReport` (speculative) |

Speculative paths dropped after the run (a child's own route, a child stopping short or failing: the replay does not follow children, so such a path is kept only when it passes):

```
write-sections-child-failed: NOT ENDED  write-sections-child-failed (expected approved; it waits on a form: form askRetry (root/AskRetry/askRetry) is open and the path has no answer left for it)
```

Notes:
- path ask-retry-retry-asked dropped: not realizable by the generated data (WriteSections: Section does not reach accepted (Draft:revise > Draft:revise > Draft ends checkFailed))
- path ask-retry-retry-asked-once dropped: not realizable by the generated data (WriteSections: Section does not reach accepted (Draft:revise > Draft:revise > Draft ends checkFailed))
- path ask-retry-retry-asked-none dropped: not realizable by the generated data (WriteSections: Section has no end outside the join (Draft ends checkFailed))
- path ask-retry-retry-asked-once-none dropped: not realizable by the generated data (WriteSections: Section has no end outside the join (Draft ends checkFailed))

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `briefDeclined` | What happens when the requester gives up at the brief, before any outline? The source names a cancel only at the outline and at the final approval. | The report ends abandoned. This is practice, not text: the text names cancelling only at the outline and at the final approval, but a requester who withdraws before giving a brief has cancelled, and there is nothing to work on. | fact | Report/Brief: the declined answer goes to the end abandoned. |
| `sectionFails` | What happens when a section's writer or reviewer cannot do its work at all? | The requester is asked whether to try again or cancel. Trying again reruns only the failed section and keeps the accepted ones; cancelling ends the report abandoned. The text rules out assembling without it ("When every section is accepted"), and this choice keeps the report on course to one of its stated endings, approved or abandoned, without discarding finished work. | assume | Report/WriteSections sends sectionMissing and childFailed to Report/AskRetry: retryAsked goes back to WriteSections, whose skipIf spares the sections accepted in this round; cancelled goes to abandoned. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- A brief with more questions than maxQuestions is asked again, and at least one question is needed: The source sets the limit and does not say what happens above it; a report with no question would have no section. (source: "up to eight questions the report must answer")
- The requester cancels by declining the outline's or the report's form: The source allows a cancel at these two points and does not say how it is given. (source: "abandoned when the requester cancels at the outline or at the final approval")
- A name that matches no section's heading sends the requester back to the final approval, told which name was not found: Only named sections are written again, so an unknown name would change nothing. (source: "asks for changes to named sections")
- The introduction and the conclusion are written again each time the report is assembled: They describe the sections, which have changed. (source: "before the report is assembled again")
- A section written again gets two new rounds of fixes, and its new remaining notes replace the old ones: It goes through step 3 again, whole. (source: "only those sections go through step 3 again")
- The appendix is left out when no reviewer note remains: It would be empty. (source: "Remaining reviewer notes are listed in an appendix")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Report/ProposeOutline` | assistant | normal | medium | `proposed` |
| `Report/Frame` | assistant | normal | medium | `framed` |
| `Section/Draft` | writer | normal | medium | `drafted` |
| `Section/Review` | reviewer | normal | medium | `passed`, `fixesNeeded` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1456 lines of JSON; 2 process(es), 14 leaves (4 agent), 19 states with composites;
- library: 41 generated files, 7771 lines; 20 generated paths.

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
  Note over Report: again: ApproveOutline —sentBack→ ProposeOutline
  Shared-->>Report: WriteSections reads rounds/*.md
  Shared-->>Report: WriteSections reads sections/*.md
  loop each item of vars.sections
    Report->>+Section: WriteSections spawns Section (id, heading, question, bullets, subject, audience, change, current, round)
      Note over Section: Write
      Section->>Section_agent: Draft (section.md, audience, bullets, change, current, heading, question, reviewNotes, subject)
      Section_agent-->>Section: section.md, Draft_rounds
      Section->>Section_agent: Review (section.md, audience, bullets, change, fixRounds, heading)
      Section_agent-->>Section: Review_rounds, fixRounds, remainingNotes, reviewNotes
      Note over Section: again: Review —fixesNeeded→ Draft
      Section->>Shared: Publish writes sections/*.md
      Section->>Shared: Publish writes notes/*.md
      Section->>Shared: Publish writes rounds/*.md
      Note over Section: again: Write —acceptedAsIs→ Publish
    Section-->>-Report: checkFailed | failed | accepted (WriteSections joins)
  end
  Note over Report: Assemble
  Shared-->>Report: JoinSections reads sections/*.md
  Report->>Report_agent: Frame (body.md, conclusion.md, introduction.md, audience, subject, title)
  Report_agent-->>Report: conclusion.md, introduction.md, Frame_rounds
  Shared-->>Report: Compose reads notes/*.md
  Report->>role_requester: AskRetry: asks askRetry
  role_requester-->>Report: answers askRetry
  Shared-->>Report: AskRetry reads rounds/*.md
  Report->>role_requester: ApproveReport: asks approveReport
  role_requester-->>Report: answers approveReport
  Note over Report: again: CountQuestions —tooManyQuestions→ Brief
  Note over Report: again: WriteSections —childFailed→ AskRetry
  Note over Report: again: AskRetry —retryAsked→ WriteSections
  Note over Report: again: MatchSections —sectionsFound→ WriteSections
  Note over Report: again: MatchSections —sectionUnknown→ ApproveReport
```

