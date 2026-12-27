# RESULT

Verified with stand-ins, no real agent tried: 2 process(es) compiled by the Formalize3 compiler from `model.json` (1374 lines) into 43 files (7495 lines). 22 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Report, Section
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/Section/process.fsm.json: EndUnfinished.unfinished "The writer or the reviewer could not finish the section after its retries." joins two facts ("or"): one event per fact, or the fact they share (chart.md, An event is one fact)
processes/Section/process.fsm.json: EndUnfinished.unfinished "The writer or the reviewer could not finish the section after its retries.": the Cast gives it to (decision), so its subject is the decision, not a role ("The check found …")
routes: ok (Report 24 pairs, 11 covering routes; Section 16 pairs, 7 covering routes; 6 ms)
cases: ok (14 table leaves, 2269 cases, 11 from cases.json; 186 ms)
  paths-needed: 17 crossings, 16 covered, 1 no path checks; keep 2 of 23 paths: approve-report-changes-asked-asked-again, real-approved
  NEEDED      Section: var reviewNotes (Review → Draft): no path checks it where it is used
  branches: 4 decision branches, 4 taken by a path
PASS       abandoned (abandoned)
PASS       approve-outline-abandoned-2 (abandoned)
PASS       approve-outline-abandoned (abandoned)
PASS       approve-outline-sent-back-asked-again (approved)
PASS       approve-outline-sent-back (approved)
PASS       approve-report-abandoned-2 (abandoned)
PASS       approve-report-abandoned (abandoned)
PASS       approve-report-changes-asked-asked-again (approved)
PASS       approve-report-changes-asked (approved)
PASS       approved (approved)
PASS       check-failed (checkFailed)
PASS       failed (failed)
PASS       propose-outline-revised (approved)
PASS       section-draft-revise (approved)
PASS       section-end-unfinished-unfinished-elsewhere (unfinished)
PASS       section-retry-reviewer-reviewer-retried-twice (approved)
PASS       section-retry-reviewer-unfinished-elsewhere (unfinished)
PASS       section-retry-writer-unfinished-elsewhere (unfinished)
PASS       section-retry-writer-writer-retried-twice (approved)
PASS       section-review-accepted-as-is (approved)
PASS       section-review-fixes-needed-twice (approved)
PASS       section-review-revise (approved)
  unproved  Report: 3 of 24 pair(s) no path's trace takes, each on a covering route: WriteSections:childFailed, Assembly/Frame:failed, Assembly/Frame:checkFailed
  unproved  Section: 1 of 16 pair(s) no path's trace takes, each on a covering route: Writing/Review:checkFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Report/WriteSections: sectionMissing → the end unfinished: sent as unfinished
EVENT   Section/RetryWriter: writerGaveUp → the end unfinished: sent as unfinished
EVENT   Section/RetryReviewer: reviewerGaveUp → the end unfinished: sent as unfinished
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
| `approve-outline-sent-back` | `approved` | `ApproveOutline` sends `sentBack` back to `ProposeOutline` twice, the second round with the same answers |
| `approve-report-changes-asked` | `approved` | `ApproveReport` sends `changesAsked` back to `WriteSections` twice, the second round with the same answers |
| `propose-outline-revised` | `approved` | the check sends a malformed answer back once: `ProposeOutline`, `Frame` |
| `approve-outline-abandoned` | `abandoned` | `ApproveOutline` sends `abandoned` |
| `approve-outline-abandoned-2` | `abandoned` | `ApproveOutline` sends `abandoned`, declined |
| `approve-report-abandoned` | `abandoned` | `ApproveReport` sends `abandoned` |
| `approve-report-abandoned-2` | `abandoned` | `ApproveReport` sends `abandoned`, declined |
| `section-review-accepted-as-is` | `approved` | one Section: loop `fixRounds` spent, `Review` sends `acceptedAsIs`, on the route of `approved` |
| `section-review-fixes-needed-twice` | `approved` | one Section: loop `fixRounds` taken twice, on the route of `approved` |
| `section-retry-writer-writer-retried-twice` | `approved` | one Section: `RetryWriter` sends `writerRetried` back to `Draft` twice, on the route of `approved` |
| `section-retry-reviewer-reviewer-retried-twice` | `approved` | one Section: `RetryReviewer` sends `reviewerRetried` back to `Review` twice, on the route of `approved` |
| `section-retry-writer-unfinished-elsewhere` | `unfinished` | one Section: `RetryWriter` sends `unfinished`, on the route of `unfinished` |
| `section-retry-reviewer-unfinished-elsewhere` | `unfinished` | one Section: `RetryReviewer` sends `unfinished`, on the route of `unfinished` |
| `section-end-unfinished-unfinished-elsewhere` | `unfinished` | one Section: `EndUnfinished` sends `unfinished`, on the route of `unfinished` |
| `section-draft-revise` | `approved` | one Section: the check sends `Draft`'s malformed answer back once, on the route of `approved` |
| `section-review-revise` | `approved` | one Section: the check sends `Review`'s malformed answer back once, on the route of `approved` |
| `approve-outline-sent-back-asked-again` | `approved` | `ApproveOutline` sends `sentBack` back to `ProposeOutline` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `Brief`, `ApproveOutline` (speculative) |
| `approve-report-changes-asked-asked-again` | `approved` | `ApproveReport` sends `changesAsked` back to `WriteSections` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `ApproveReport` (speculative) |

Notes:
- path unfinished dropped: not realizable by the generated data (WriteSections: Section has no end outside the join)
- path write-sections-child-failed dropped: not realizable by the generated data (WriteSections: Section has no agent on its way to fail (Draft:failed > RetryWriter:writerRetried > Draft:failed > RetryWriter:writerRetried > Draft:failed > RetryWriter ends unfinished))
- path unfinished-none dropped: not realizable by the generated data (WriteSections: Section has no end outside the join)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `redoRounds` | When a section goes through writing again after the final approval, does it get two new rounds of fixes? | Yes, two new rounds each time. The text says those sections "go through step 3 again", and step 3 includes up to "two rounds of fixes". | fact | Section.loops.fixRounds: each return from Report/ApproveReport starts a new Section run, whose count starts at zero. |
| `child-failure:Report/WriteSections.next.childFailed` | when one Section child fails, what happens to the others and to Report? Today the whole run fails | One section failing should not cancel the others: they carry on to acceptance and their work is kept. Retry the failed writer or reviewer a limited number of times (common practice, not in the text). If it still cannot finish, Report stops unfinished without assembling. This is not the "abandoned" ending, which happens only when the requester cancels. | assume | Section/RetryWriter and Section/RetryReviewer (maxRetries each, 2), then the Section end unfinished; Report/WriteSections waits for every section, then sends sectionMissing to the end unfinished (childFailed keeps the engine default: every failure of a writer or reviewer is already caught inside Section); accepted sections stay in the shared data. |
| `sectionFails` | What happens when a section's writer or reviewer cannot finish its work? | The run stops unfinished, without a report (after a few retries). The text assembles only "When every section is accepted", and a report missing a section would leave one of the requester's questions unanswered. | assume | Report/WriteSections.next.sectionMissing and the Report end unfinished, after the retries of Section/RetryWriter and Section/RetryReviewer. |
| `otherChanges` | At the final approval, can the requester ask for changes outside the sections (title, outline, introduction, conclusion)? | No, only to named sections. The text says the requester "asks for changes to named sections". | fact | Report/ApproveReport: changesAsked needs names of sections in the outline and goes to WriteSections. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- A requester who turns the brief down abandons the report: The source names cancelling only at the outline and the final approval; abandoned is its only end that is not the goal. (source: "abandoned when the requester cancels at the outline or at the final approval")
- The brief holds at least one question: The outline has one section per question, so a report without a question would have no section. (source: "up to eight questions the report must answer")
- A name that is no section of the outline makes the final approval form ask again: Only named sections are written again, so each name must be one of the outline's. (source: "asks for changes to named sections")
- The introduction and the conclusion are written anew each time the report is assembled: They must agree with the sections that changed. (source: "before the report is assembled again")
- The appendix is left out when no reviewer notes remain: There is nothing to list. (source: "Remaining reviewer notes are listed in an appendix")
- A brief with more than eight questions makes the form ask again: The source allows up to eight; which to drop is the requester's choice. (source: "up to eight questions the report must answer")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Report/ProposeOutline` | assistant | normal | medium | `outlined` |
| `Report/Frame` | assistant | normal | medium | `framed` |
| `Section/Draft` | writer | normal | medium | `drafted` |
| `Section/Review` | reviewer | normal | low | `reviewAccepted`, `fixesNeeded` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1374 lines of JSON; 2 process(es), 14 leaves (4 agent), 19 states with composites;
- library: 43 generated files, 7495 lines; 22 generated paths.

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
  Report->>Report_agent: ProposeOutline (audience, comments, questions, sections, subject, title)
  Report_agent-->>Report: ProposeOutline_rounds, sections, title
  Report->>role_requester: ApproveOutline: asks approveOutline
  role_requester-->>Report: answers approveOutline
  Note over Report: again: ApproveOutline —sentBack→ ProposeOutline
  Shared-->>Report: WriteSections reads sections/*.md
  loop each item of vars.sections
    Report->>+Section: WriteSections spawns Section (id, heading, question, bullets, subject, audience, changes, current)
      Note over Section: Writing
      Section->>Section_agent: Draft (section.md, audience, bullets, changes, current, heading, question, reviewNotes, subject)
      Section_agent-->>Section: section.md, Draft_rounds
      Section->>Section_agent: Review (section.md, audience, bullets, changes, fixRounds)
      Section_agent-->>Section: Review_rounds, fixRounds, remainingNotes, reviewNotes
      Note over Section: again: Review —fixesNeeded→ Draft
      Note over Section: again: Review —checkFailed→ EndUnfinished
      Note over Section: again: RetryWriter —writerRetried→ Draft
      Note over Section: again: RetryReviewer —reviewerRetried→ Review
      Section->>Shared: Publish writes sections/*.md
      Section->>Shared: Publish writes sections/*.notes.md
      Note over Section: again: Writing —acceptedAsIs→ Publish
    Section-->>-Report: unfinished | accepted (WriteSections joins)
  end
  Note over Report: Assembly
  Shared-->>Report: JoinSections reads sections/*.md
  Report->>Report_agent: Frame (body.md, conclusion.md, introduction.md, audience, questions, subject, title)
  Report_agent-->>Report: conclusion.md, introduction.md, Frame_rounds
  Shared-->>Report: Assemble reads sections/*.notes.md
  Report->>role_requester: ApproveReport: asks approveReport
  role_requester-->>Report: answers approveReport
  Note over Report: again: ApproveReport —changesAsked→ WriteSections
```

