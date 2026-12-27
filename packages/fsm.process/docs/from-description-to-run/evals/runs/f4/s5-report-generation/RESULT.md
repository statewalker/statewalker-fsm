# RESULT

Verified with stand-ins, no real agent tried: 2 process(es) compiled by the Formalize3 compiler from `model.json` (1440 lines) into 40 files (7425 lines). 19 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Report, Section
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Report 28 pairs, 12 covering routes; Section 14 pairs, 6 covering routes; 6 ms)
cases: ok (17 table leaves, 2109 cases, 9 from cases.json; 440 ms)
  paths-needed: 18 crossings, 17 covered, 1 no path checks; keep 3 of 20 paths: final-approval-changes-asked-asked-again, real-approved, section-retry-retries-spent-some-failed
  NEEDED      Section: var reviewNotes (Review → Draft): no path checks it where it is used
  branches: 4 decision branches, 4 taken by a path
PASS       abandoned (abandoned)
PASS       approve-outline-abandoned (abandoned)
PASS       approve-outline-sent-back-asked-again (approved)
PASS       approve-outline-sent-back (approved)
PASS       approved (approved)
PASS       check-failed (checkFailed)
PASS       failed (failed)
PASS       final-approval-abandoned (abandoned)
PASS       final-approval-changes-asked-asked-again (approved)
PASS       final-approval-changes-asked (approved)
PASS       frame-failed (incomplete)
PASS       incomplete (incomplete)
PASS       propose-outline-revised (approved)
PASS       section-draft-revise (approved)
PASS       section-retry-retries-spent-some-failed (technicalFailure)
PASS       section-retry-retry-twice (approved)
PASS       section-review-accepted-as-is (approved)
PASS       section-review-fixes-needed-twice (approved)
PASS       section-review-revise (approved)
  unproved  Report: 1 of 28 pair(s) no path's trace takes, each on a covering route: Sections:childFailed
  unproved  Section: 3 of 14 pair(s) no path's trace takes, each on a covering route: Writing/Review:failed, Writing/Draft:checkFailed, Writing/Review:checkFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Report/ReportFailure: failureReported → the end technicalFailure: sent as technicalFailure
EVENT   Report/SaveIncomplete: incompleteSaved → the end incomplete: sent as incomplete
EVENT   Section/MarkFailed: marked → the end sectionFailed: sent as sectionFailed
```

## Findings

- owner `child-failure:Report/Sections.next.childFailed`: when one Section child fails, what happens to the others and to Report? Today the whole run fails

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `approved` | `approved` | the shortest route to the end `approved` |
| `abandoned` | `abandoned` | the shortest route to the end `abandoned` |
| `incomplete` | `incomplete` | the shortest route to the end `incomplete` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `approve-outline-sent-back` | `approved` | `ApproveOutline` sends `sentBack` back to `ProposeOutline` twice, the second round with the same answers |
| `final-approval-changes-asked` | `approved` | `FinalApproval` sends `changesAsked` back to `Sections` twice, the second round with the same answers |
| `propose-outline-revised` | `approved` | the check sends a malformed answer back once: `ProposeOutline`, `Frame` |
| `approve-outline-abandoned` | `abandoned` | `ApproveOutline` sends `abandoned`, declined |
| `frame-failed` | `incomplete` | `Frame` sends `failed` |
| `final-approval-abandoned` | `abandoned` | `FinalApproval` sends `abandoned`, declined |
| `section-review-accepted-as-is` | `approved` | one Section: loop `fixRounds` spent, `Review` sends `acceptedAsIs`, on the route of `approved` |
| `section-review-fixes-needed-twice` | `approved` | one Section: loop `fixRounds` taken twice, on the route of `approved` |
| `section-retry-retry-twice` | `approved` | one Section: `Retry` sends `retry` back to `Draft` twice, on the route of `approved` |
| `section-draft-revise` | `approved` | one Section: the check sends `Draft`'s malformed answer back once, on the route of `approved` |
| `section-review-revise` | `approved` | one Section: the check sends `Review`'s malformed answer back once, on the route of `approved` |
| `section-retry-retries-spent-some-failed` | `technicalFailure` | one Section: `Retry` sends `retriesSpent`, on the route of `approved`; there `AllAccepted` sends `someFailed` |
| `approve-outline-sent-back-asked-again` | `approved` | `ApproveOutline` sends `sentBack` back to `ProposeOutline` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `Brief`, `ApproveOutline` (speculative) |
| `final-approval-changes-asked-asked-again` | `approved` | `FinalApproval` sends `changesAsked` back to `Sections` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `FinalApproval` (speculative) |

Notes:
- no writer of failed-sections.md before it is read
- path technical-failure dropped: not realizable by the generated data (AllAccepted sends allAccepted, not someFailed)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `cancelAtBrief` | Where does the run end when the requester gives up already at the brief? The source names a cancel only at the outline and at the final approval. | It ends abandoned, as at the outline. This is practice, not text: the text names cancel only at the outline and the final approval, but a requester can always withdraw before any work is done, and abandoned is the process's only non-approved ending. | fact | Report/Brief: its declined answer goes to the end abandoned. |
| `child-failure:Report/Sections.next.childFailed` | when one Section child fails, what happens to the others and to Report? Today the whole run fails | One section failing should not stop the others or discard their work. The other sections carry on and the failed one is retried (twice is enough). Assembly waits for it, because the report needs every section. If it still fails, the run stops as a technical failure, reported as such and not recorded as approved or abandoned, with the finished sections kept so it can be resumed. A technical failure does not count against the two rounds of fixes. | assume | Section/Retry (maxRetries 2, counted in retries, apart from fixRounds) and Section/MarkFailed; Report/Sections joins on accepted and sectionFailed, Report/ListFailures lists the failed ones, Report/AllAccepted lets only a full set through to Assembly, Report/ReportFailure writes failure.md and the run ends technicalFailure. |
| `freshFixRounds` | When a section goes through step 3 again after the final approval, does it get two new rounds of fixes? | Yes, two new rounds. The text sends those sections "through step 3 again", and step 3 includes up to two rounds of fixes, so the requested changes get their own room to be checked and fixed. | fact | Report/FinalApproval changesAsked goes to Report/Sections, which starts a new Section child for each named section, with its own fixRounds (bound 2). |
| `changesOutsideSections` | At the final approval, may the requester ask for changes to the title, the introduction or the conclusion, or only to sections of the outline? | Only to sections of the outline: the requester "asks for changes to named sections; only those sections go through step 3 again before the report is assembled again". The introduction and conclusion are written as part of assembly (step 4), so reassembly writes them again. | fact | Report/FinalApproval accepts only the outline's sections in changesAsked; the phase Assembly runs Frame again each time. |
| `agent-failure:Report.steps[ProposeOutline,Frame].next.failed` | when an agent step of Report fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? ProposeOutline; Frame | ProposeOutline: ending the run as failed is right, since no approved outline or written sections exist yet to keep (the requester can simply start again). Frame (taken to be the step that writes the introduction and conclusion): do not discard the work. After any ordinary retry, the run may still end failed, but it should hand back the approved outline, the accepted sections in outline order under the title, and the remaining reviewer notes, clearly marked as incomplete (no introduction or conclusion) and not approved. The text does not cover agent failures; this choice serves its purpose because the accepted sections are the bulk of the report and costly to lose. | assume | Report/ProposeOutline routes failed and checkFailed to the run's own failed ends. Report/Frame routes both to Report/SaveIncomplete, which writes incomplete-report.md, and the run ends incomplete (not a success). |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- A run stopped by a technical failure is not resumed by the process itself: An end is final in the model. The nearest reading: the finished sections stay in the run's shared data and failure.md names what is missing, for whoever resumes the work. (source: "(assumed) the owner's answer: the failed section is retried twice, then the run stops as a technical failure")

## Assumptions and ambiguities

- The appendix is left out when no reviewer notes remain: It would list nothing. (source: "Remaining reviewer notes are listed in an appendix")
- A section redone starts from its accepted text and the requester's changes, and its earlier remaining notes are replaced by those of the new review: The requester asked for changes to that text, and the old notes speak of a text that is gone. (source: "only those sections go through step 3 again")
- A change request naming no section, or one the report does not have, is asked again: Only named sections go through step 3 again; without a known name there is nothing to redo. (source: "asks for changes to named sections")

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

- model: 1440 lines of JSON; 2 process(es), 17 leaves (4 agent), 22 states with composites;
- library: 40 generated files, 7425 lines; 19 generated paths.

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
  Shared-->>Report: Sections reads sections/*.md
  loop each item of vars.sections
    Report->>+Section: Sections spawns Section (id, heading, question, points, subject, audience, changes, previous)
      Note over Section: Writing
      Section->>Section_agent: Draft (section.md, audience, changes, heading, points, previous, question, reviewNotes, sentDraft, subject)
      Section_agent-->>Section: section.md, Draft_rounds, sentDraft
      Section->>Section_agent: Review (section.md, audience, changes, fixRounds, heading, points)
      Section_agent-->>Section: Review_rounds, fixRounds, remainingNotes, reviewNotes
      Note over Section: again: Review —fixesNeeded→ Draft
      Section->>Shared: Publish writes sections/*.md
      Section->>Shared: Publish writes notes/*.md
      Section->>Shared: Publish writes failures/*.md
      Section->>Shared: MarkFailed writes failures/*.md
      Note over Section: again: Writing —failed→ Retry
      Note over Section: again: Writing —acceptedAsIs→ Publish
      Note over Section: again: Retry —retry→ Writing
    Section-->>-Report: sectionFailed | accepted (Sections joins)
  end
  Shared-->>Report: ListFailures reads failures/*.md
  Note over Report: Assembly
  Shared-->>Report: JoinSections reads sections/*.md
  Report->>Report_agent: Frame (body.md, conclusion.md, introduction.md, audience, sentFrame, subject, title)
  Report_agent-->>Report: conclusion.md, introduction.md, Frame_rounds, sentFrame
  Shared-->>Report: Assemble reads notes/*.md
  Shared-->>Report: ReportFailure reads failures/*.md
  Shared-->>Report: SaveIncomplete reads notes/*.md
  Report->>role_requester: FinalApproval: asks finalApproval
  role_requester-->>Report: answers finalApproval
  Note over Report: again: Assembly —failed→ SaveIncomplete
  Note over Report: again: FinalApproval —changesAsked→ Sections
```

