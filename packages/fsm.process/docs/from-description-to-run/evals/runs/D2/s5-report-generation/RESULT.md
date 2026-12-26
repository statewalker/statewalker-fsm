# RESULT

Verified: 2 process(es) compiled by the D compiler from `model.json` (1195 lines) into 30 files (5280 lines). 11 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Report, Section
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Report 29 pairs, 11 covering routes; Section 12 pairs, 5 covering routes; 6 ms)
cases: ok (15 table leaves, 7149 cases, 9 from cases.json; 328 ms)
  paths-needed: 19 crossings, 13 covered, 6 no path checks; keep 2 of 12 paths: named-sections-sections-known, real-approved
  NEEDED      Report: var attempts (ApproveOutline, Attempts, ApproveReport → Attempts): no path checks it where it is used
  NEEDED      Report: file missing.md (ListMissing → Attempts): no path checks it where it is used
  NEEDED      Report: parameter id of Section (Sections → Section/Publish, Section/KeepDraft): no path checks it where it is used
  NEEDED      Section: var remainingNotes (Review → Publish): no path checks it where it is used
  NEEDED      Section: var reviewNotes (Review → Draft): no path checks it where it is used
  NEEDED      Section: file section.md (Draft → Review, Publish, KeepDraft): no path checks it where it is used
PASS       abandoned (abandoned)
PASS       approve-outline-abandoned (abandoned)
PASS       approve-outline-outline-sent-back (approved)
PASS       approve-report-abandoned (abandoned)
PASS       approved (approved)
PASS       check-failed (checkFailed)
PASS       failed (failed)
PASS       frame-revised (approved)
PASS       named-sections-sections-known (approved)
PASS       outline-revised (approved)
PASS       section-fix-rounds (approved)
  unproved  Report: 11 of 29 pair(s) no path's trace takes, each on a covering route: Brief:reask, ApproveOutline:reask, Sections:sectionMissing, Sections:childFailed, ListMissing:missingListed, Assembly/Frame:failed, Attempts:attemptsRemain, Attempts:attemptsSpent, ApproveReport:reask, Assembly/Frame:checkFailed, NamedSections:sectionUnknown
  unproved  Section: 7 of 12 pair(s) no path's trace takes, each on a covering route: Draft:revise, Draft:failed, Review:revise, Review:failed, KeepDraft:notAccepted, Draft:checkFailed, Review:checkFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
ok
```

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `approved` | `approved` | the shortest route to the end `approved` |
| `abandoned` | `abandoned` | the shortest route to the end `abandoned` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `approve-outline-outline-sent-back` | `approved` | `ApproveOutline` sends `outlineSentBack` back to `Outline` twice, the second round with the same answers |
| `named-sections-sections-known` | `approved` | `NamedSections` sends `sectionsKnown` back to `Sections` twice, the second round with the same answers |
| `named-sections-section-unknown` | `approved` | `NamedSections` sends `sectionUnknown` back to `ApproveReport` twice, the second round with the same answers |
| `outline-revised` | `approved` | `Outline`'s check sends a malformed answer back once |
| `frame-revised` | `approved` | `Frame`'s check sends a malformed answer back once |
| `approve-outline-abandoned` | `abandoned` | `ApproveOutline` sends `abandoned` |
| `approve-report-abandoned` | `abandoned` | `ApproveReport` sends `abandoned` |
| `section-fix-rounds` | `approved` | in each Section, loop `fixRounds` taken 2 time(s), then `acceptedAsIs`, on the route of `approved` |

Notes:
- no writer of redoSections before it is read
- path named-sections-section-unknown dropped: not realizable by the generated data (NamedSections sends sectionsKnown, not sectionUnknown)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `section-not-written` | What happens when a section's writer or reviewer cannot deliver a usable result, so the section is never accepted? | Write the missing section again before assembling, because the report must answer each question and the text joins sections only "When every section is accepted". The text is silent on failure, so as a practical limit I would accept up to two fresh attempts. If it still fails, assemble with the gap clearly marked (keeping any unreviewed draft, labelled as unreviewed) and listed in the appendix, so the requester can name that section at the final approval or cancel. | assume | Section: Draft and Review send checkFailed and failed to KeepDraft, ending notAccepted; Report: ListMissing sends the missing sections back to Sections, the decision Attempts allows missingAttempts (2), then attemptsSpent goes to Assembly, whose Join marks the gap in body.md and lists it in appendix.md |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- A requester cancelling at the brief abandons the report: Every form can be declined, and abandoned is the only end the source names for a cancel. (source: "abandoned when the requester cancels")
- A change request naming a section the outline does not have goes back to the requester: Only sections of the outline can go through step 3 again. (source: "asks for changes to named sections")
- The introduction and the conclusion are written again each time the report is assembled: They must fit the changed sections. (source: "before the report is assembled again")
- A section written again has two new rounds of fixes, and its new remaining notes replace the old ones: It goes through the whole of step 3 again. (source: "only those sections go through step 3 again")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Report/Outline` | assistant | normal | medium | `proposed` |
| `Report/Frame` | assistant | normal | medium | `framed` |
| `Section/Draft` | writer | normal | medium | `drafted` |
| `Section/Review` | reviewer | normal | medium | `sectionAccepted`, `fixesNeeded` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1195 lines of JSON; 2 process(es), 15 leaves (4 agent), 18 states with composites;
- library: 30 generated files, 5280 lines; 11 generated paths.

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
  Report->>Report_agent: Outline (audience, outlineComments, questions, reportTitle, sections, subject)
  Report_agent-->>Report: Outline_rounds, reportTitle, sections
  Report->>Person: ApproveOutline: asks approveOutline
  Person-->>Report: answers approveOutline
  loop each item of vars.sections
    Report->>+Section: Sections spawns Section (id, heading, question, bullets, subject, audience, changeRequest, previousReport)
      Section->>Section_agent: Draft (section.md, reviewNotes)
      Section_agent-->>Section: section.md, Draft_rounds
      Section->>Section_agent: Review (section.md, fixRounds)
      Section_agent-->>Section: Review_rounds, fixRounds, remainingNotes, reviewNotes
      Section->>Shared: KeepDraft writes drafts/*.md
      Section->>Shared: KeepDraft writes status/*.md
      Section->>Shared: Publish writes sections/*.md
      Section->>Shared: Publish writes notes/*.md
      Section->>Shared: Publish writes status/*.md
      Note over Section: again: Draft —failed→ KeepDraft
      Note over Section: again: Review —acceptedAsIs→ Publish
      Note over Section: again: Review —fixesNeeded→ Draft
      Note over Section: again: Review —checkFailed→ KeepDraft
      Note over Section: again: Review —failed→ KeepDraft
    Section-->>-Report: accepted | notAccepted (Sections joins)
  end
  Note over Report: Assembly
  Shared-->>Report: Join reads drafts/*.md
  Shared-->>Report: Join reads notes/*.md
  Shared-->>Report: Join reads sections/*.md
  Shared-->>Report: Join reads status/*.md
  Report->>Report_agent: Frame (body.md, conclusion.md, introduction.md, audience, reportTitle, subject)
  Report_agent-->>Report: conclusion.md, introduction.md, Frame_rounds
  Shared-->>Report: ListMissing reads status/*.md
  Report->>Person: ApproveReport: asks approveReport
  Person-->>Report: answers approveReport
  Note over Report: again: ApproveOutline —outlineSentBack→ Outline
  Note over Report: again: Attempts —attemptsRemain→ Sections
  Note over Report: again: Attempts —attemptsSpent→ Assembly
  Note over Report: again: NamedSections —sectionsKnown→ Sections
  Note over Report: again: NamedSections —sectionUnknown→ ApproveReport
```

