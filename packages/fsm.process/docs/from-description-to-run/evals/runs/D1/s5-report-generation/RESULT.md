# RESULT

Verified: 2 process(es) compiled by the D compiler from `model.json` (1427 lines) into 26 files (5244 lines). 7 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Report, Section
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Report 26 pairs, 10 covering routes; Section 15 pairs, 7 covering routes; 7 ms)
cases: ok (14 table leaves, 7343 cases, 11 from cases.json; 766 ms)
  paths-needed: 18 crossings, 10 covered, 8 no path checks; keep 2 of 8 paths: named-sections-sections-named, real-approved
  NEEDED      Report: var redo (ApproveOutline, NamedSections → Sections): no path checks it where it is used
  NEEDED      Report: file body.md (Join → Frame, Assemble): no path checks it where it is used
  NEEDED      Report: file introduction.md (Frame → Assemble): no path checks it where it is used
  NEEDED      Report: file conclusion.md (Frame → Assemble): no path checks it where it is used
  NEEDED      Report: parameter id of Section (Sections → Section/Publish): no path checks it where it is used
  NEEDED      Section: var remainingNotes (Review → Publish): no path checks it where it is used
  NEEDED      Section: var reviewNotes (Review → Draft): no path checks it where it is used
  NEEDED      Section: file section.md (Draft → Review, Publish): no path checks it where it is used
PASS       abandoned (abandoned)
PASS       approve-outline-outline-sent-back (approved)
PASS       approved (approved)
PASS       check-failed (checkFailed)
PASS       failed (failed)
PASS       named-sections-section-unknown (approved)
PASS       named-sections-sections-named (approved)
  unproved  Report: 10 of 26 pair(s) no path's trace takes, each on a covering route: Brief:reask, ApproveOutline:abandoned, ApproveOutline:reask, Sections:failed, Sections:childFailed, Assembly/Frame:revise, Assembly/Frame:failed, FinalApproval:abandoned, FinalApproval:reask, Assembly/Frame:checkFailed
  unproved  Section: 12 of 15 pair(s) no path's trace takes, each on a covering route: Draft:revise, Draft:failed, Review:acceptedAsIs, Review:fixesNeeded, Review:revise, Review:failed, RetryDraft:retryDraft, RetryDraft:failed, RetryReview:retryReview, RetryReview:failed, Draft:checkFailed, Review:checkFailed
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
| `named-sections-sections-named` | `approved` | `NamedSections` sends `sectionsNamed` back to `Sections` twice, the second round with the same answers |
| `named-sections-section-unknown` | `approved` | `NamedSections` sends `sectionUnknown` back to `FinalApproval` twice, the second round with the same answers |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `section-failed` | What happens when a section's writer or reviewer cannot finish its work (an agent failure), so the section is never accepted? | The run stops as failed; nothing is assembled. As ordinary practice (not in the text), retry the failed writer or reviewer a limited number of times first. A report missing a section would leave one of the requester's questions unanswered, and the text assembles only "When every section is accepted". A technical failure is neither approval nor abandonment by the requester, so report it as a failure. | assume | Section: Draft and Review `failed` go to RetryDraft and RetryReview (parameter maxRetries, 2), and malformed answers are sent back within `rounds` 3; then the section ends failed, so Sections ends the run as a failure (`failed`), before Assembly. |
| `changes-outside-sections` | At the final approval, may the requester ask for changes to the title, the introduction or the conclusion, which are not outline sections? | No: only outline sections can be named, and the form is asked again otherwise. The text says the requester "asks for changes to named sections; only those sections go through step 3 again", and the introduction and conclusion are written by the assistant at assembly, not through step 3. | fact | Report: FinalApproval names sections by number; NamedSections sends an unknown one back to FinalApproval. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- The requester gives at least one question: The outline has one section per question: without one there is no section to write. (source: "up to eight questions the report must answer")
- Cancelling at the brief also ends abandoned: The source names cancelling only at the outline and the final approval; abandoned is its only end that is not the goal. (source: "abandoned when the requester cancels at the outline or at the final approval")
- Sections are named by their outline number, and one text gives the changes for all the named sections: Numbers are matched exactly; each writer makes the changes that concern its section. (source: "asks for changes to named sections")
- The introduction and conclusion are written again at each assembly, and a section written again gets two new rounds of fixes: They must fit the changed sections, and the section goes through step 3 again whole. (source: "only those sections go through step 3 again before the report is assembled again")
- A writer or a reviewer that could not work is tried again at most twice: The owner asked for a limited number of retries without giving it. (source: "When every section is accepted")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Report/Outline` | assistant | normal | medium | `proposed` |
| `Report/Frame` | assistant | normal | medium | `framed` |
| `Section/Draft` | writer | normal | medium | `drafted` |
| `Section/Review` | reviewer | normal | medium | `reviewPassed`, `fixesNeeded` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1427 lines of JSON; 2 process(es), 14 leaves (4 agent), 17 states with composites;
- library: 26 generated files, 5244 lines; 7 generated paths.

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
  Report->>Report_agent: Outline (audience, outlineComments, questions, reportTitle, sections, subject)
  Report_agent-->>Report: Outline_rounds, reportTitle, sections
  Report->>Person: ApproveOutline: asks approveOutline
  Person-->>Report: answers approveOutline
  Shared-->>Report: Sections reads sections/*.md
  loop each item of vars.sections
    Report->>+Section: Sections spawns Section (id, question, heading, points, subject, audience, reportTitle, changes, previous)
      Section->>Section_agent: Draft (section.md, reviewNotes)
      Section_agent-->>Section: section.md, Draft_rounds
      Section->>Section_agent: Review (section.md, fixRounds)
      Section_agent-->>Section: Review_rounds, fixRounds, remainingNotes, reviewNotes
      Section->>Shared: Publish writes sections/*.md
      Section->>Shared: Publish writes notes/*.md
      Note over Section: again: Review —acceptedAsIs→ Publish
      Note over Section: again: Review —fixesNeeded→ Draft
      Note over Section: again: RetryDraft —retryDraft→ Draft
      Note over Section: again: RetryReview —retryReview→ Review
    Section-->>-Report: checkFailed | accepted | failed (Sections joins)
  end
  Note over Report: Assembly
  Shared-->>Report: Join reads sections/*.md
  Report->>Report_agent: Frame (body.md, conclusion.md, introduction.md, audience, reportTitle, subject)
  Report_agent-->>Report: conclusion.md, introduction.md, Frame_rounds
  Shared-->>Report: Assemble reads notes/*.md
  Report->>Person: FinalApproval: asks finalApproval
  Person-->>Report: answers finalApproval
  Note over Report: again: ApproveOutline —outlineSentBack→ Outline
  Note over Report: again: NamedSections —sectionsNamed→ Sections
  Note over Report: again: NamedSections —sectionUnknown→ FinalApproval
```

