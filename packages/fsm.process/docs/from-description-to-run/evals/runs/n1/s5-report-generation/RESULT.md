# RESULT

Verified with stand-ins, no real agent tried: 2 process(es) compiled by the Formalize3 compiler from `model.json` (2030 lines) into 55 files (15225 lines). 33 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Report, Section
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/Section/process.fsm.json: Revise.kept "The writer left the section as it is and said why." joins two facts ("and said"): one event per fact, or the fact they share (chart.md, An event is one fact)
routes: ok (Report 32 pairs, 10 covering routes; Section 20 pairs, 6 covering routes; 10 ms)
cases: ok (21 table leaves, 8775 cases, 15 from cases.json; 1 events produced only with route data; 889 ms)
  paths-needed: 24 crossings, 23 covered, 1 no path checks; keep 4 of 34 paths: introduce-failed, propose-outline-check-failed, real-approved, section-review-accepted-as-is
  NEEDED      Section: var sentRevise (Draft, Revise → Revise): no path checks it where it is used
  branches: 0 decision branches, 0 taken by a path
PASS       abandoned (abandoned)
PASS       approve-outline-abandoned-2 (abandoned)
PASS       approve-outline-abandoned-sets (abandoned)
PASS       approve-outline-abandoned (abandoned)
PASS       approve-outline-outline-approved-sets (approved)
PASS       approve-outline-sent-back-asked-again (approved)
PASS       approve-outline-sent-back (approved)
PASS       approved (approved)
PASS       introduce-failed (workStopped)
PASS       introduce-stopped (workStopped)
PASS       judge-abandoned-2 (abandoned)
PASS       judge-abandoned-sets (abandoned)
PASS       judge-abandoned (abandoned)
PASS       judge-framing-named-asked-again (approved)
PASS       judge-framing-named (approved)
PASS       judge-sections-to-change-sets-2 (approved)
PASS       judge-sections-to-change-sets (approved)
PASS       name-sections-abandoned (abandoned)
PASS       name-sections-sections-named-asked-again (approved)
PASS       name-sections-sections-named-sets-2 (approved)
PASS       name-sections-sections-named (approved)
PASS       propose-outline-check-failed (workStopped)
PASS       propose-outline-failed (workStopped)
PASS       propose-outline-revised (approved)
PASS       section-draft-revise (approved)
PASS       section-draft-stopped-draft-stopped-elsewhere (workStopped)
PASS       section-review-accepted-as-is (approved)
PASS       section-review-fixes-needed-twice (approved)
PASS       section-review-revise (approved)
PASS       section-review-stopped-review-stopped-elsewhere (workStopped)
PASS       section-revise-kept-twice (approved)
PASS       section-revise-revise (approved)
PASS       section-revise-stopped-revise-stopped-elsewhere (workStopped)
  unproved  Report: 2 of 32 pair(s) no path's trace takes, each on a covering route: Sections:childFailed, SectionsChildFailed:sectionsChildFailed
  unproved  Section: 3 of 20 pair(s) no path's trace takes, each on a covering route: DraftAndReview/Draft:checkFailed, DraftAndReview/Review:checkFailed, DraftAndReview/Revise:checkFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
COVER   Report/SectionsChildFailed: no generated path sends sectionsChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
EVENT   Report/Tell: told → the end workStopped: sent as workStopped
EVENT   Section/Publish: published → the end accepted: sent as accepted
EVENT   Section/TellStop: told → the end sectionStopped: sent as sectionStopped
```

## Acceptance criteria nothing proves

None: each has a check, a judge or a person (MAPPING.md).

## Review

Three readers who did not write the library read the source and every process as generated, each following one kind of thread to its end: what people say (words), what is promised or bounded (bounds), what the work finds or makes (results).

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | bounds | 2 | 1 | 0 |
| 1 | results | 4 | 1 | 0 |
| 1 | words | 6 | 1 | 0 |
| 2 | bounds | 1 | 0 | 0 |
| 2 | results | 1 | 0 | 0 |
| 2 | words | 2 | 1 | 0 |

Sent to the writer:

- medium `Section/Draft`: On a fix round, `drafted` is refused unless section.md differs from the last accepted draft. A writer who rightly leaves the text as it is (for example, a note asks for facts the writer may not make up) is refused until `checkFailed`; the Section ends unaccepted and the whole report goes to Tell instead of keeping the note after two rounds. (it says: "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it.") Suggested: Drop the must-differ condition, so an unchanged draft goes back to the reviewer and counts towards the two rounds.
- low `Report/Tell`: Tell promises to say what is done, but its text depends only on `outlineVerdict`. After Introduce fails, or a redo round fails after a report was already assembled, stopped.md says only that the outline is approved and the report is not finished, omitting the accepted sections and the earlier, unapproved report.md. Suggested: Have stopped.md also name the section texts present in the shared data and say when an earlier, unapproved report.md exists.
- medium `Report/Tell`: When a section's writer or reviewer gives no result, or Introduce does, stopped.md says at most "The outline is approved; the report is not finished." It names no failed section or reason for it, and none of the sections already accepted, although Tell promises what is done. After a sectionsNamed round it also leaves unsaid that report.md still holds the earlier, unapproved version without the requested changes. Suggested: Have sectionStopped record which sections failed and how they ended, and have Tell list the accepted sections and say that any report.md present is an earlier, unapproved version.
- low `Report/ApproveOutline`: A comment typed while approving the outline is kept only as sectionComments, so a remark on the title, introduction or conclusion is never acted on or answered. On the first draft the writer is told to apply comments only when currentText is not empty, while the reviewer checks them, so a section remark can cost a fix round. (it says: "The requester approves the outline or sends it back with comments") Suggested: Tell the writer to follow `comments` on a first draft too, and pass the approval comment to Introduce, or say on the form that it goes only to the section writers.
- low `Report/Assemble/Introduce`: Introduce is told to say which questions the report answers, but it is given neither `questions` nor `sections`; body.md holds only headings and texts. It has to guess the questions, including after outline comments changed them. Suggested: Give Introduce the `sections` variable, which holds the approved questions, and name it in its prompt.
- low `Report/Outline/ApproveOutline`: The form says "Revised by your comments: …" whether or not they were applied. A comment the check forbids, such as adding a ninth question, comes back unapplied under that line, and ProposeOutline has no way to say what it left out. Suggested: Word the line as "Your last comments: …", or let ProposeOutline return what it could not apply and show that on the form.
- high `Section/Draft`: The requester names sections by number and writes one comment text for all of them, such as "2: add an example; 3: shorten", and every writer and reviewer gets that whole text to apply "as far as they concern this section". Neither Draft nor Review is given `number`, so they must guess which part is theirs and can apply another section's change or skip their own; outline-approval comments that cite section numbers fail the same way. (it says: "The requester approves the report or asks for changes to named sections") Suggested: Add the start parameter `number` to what Draft and Review read, and tell both that comments refer to sections by it.
- high `Section`: The requester's subject is never passed to a section: the writers and reviewers get only the question, heading, bullets and audience, not the subject or title. With questions such as "What are the risks?", a writer whose heading and bullets do not repeat the subject writes about the wrong thing or in generalities, and the reviewer cannot tell. (it says: "The requester gives the subject, the audience, and up to eight questions the report must answer.") Suggested: Pass `subject` (and `title`) from Sections' spawn into Section, and have Draft and Review read them.
- medium `Section/Review`: Neither prompt says the requester's comments outrank the approved bullets, so a change such as "drop the cost comparison" that one bullet promises is carried out by the writer and then listed by the reviewer as a missing bullet. The writer is told to fix that note and puts the content back, or the section ends with a false note in the appendix; a later redo, which no longer carries the earlier comment, can also restore it. (it says: "The requester approves the report or asks for changes to named sections") Suggested: Say in Draft and Review that the comments prevail where they differ from the bullets, and that earlier requested changes in currentText are not faults.
- low `Report/Introduce`: Introduce is told to say which questions the report answers, but it reads neither `questions` nor `sections`, only the subject, audience, title and section headings and texts. The introduction therefore states questions the assistant reconstructs, which can differ from those the requester asked and approved. (it says: "The requester gives the subject, the audience, and up to eight questions the report must answer.") Suggested: Have Introduce read `sections`, which holds the approved questions.
- low `Report/FinalApproval`: A request to reword a named section's heading passes the form, but the writer is told not to write the heading and JoinSections takes it from the unchanged outline. The report returns with the old heading, or the writer's substitute heading inside the text, and nobody says it cannot be done. (it says: "asks for changes to named sections") Suggested: Either let a section round return a new heading, or say in the form's message that headings and the title stand as approved.
- low `Report/FinalApproval`: Fields that do not belong to the chosen verdict are accepted and dropped: `sections` and `comments` with changeFraming are never carried out, and `comments` or `framing` with approve end the run with the requested changes unmade. (it says: "The requester approves the report or asks for changes to named sections") Suggested: Accept approve only when the change fields are blank, and changeFraming only when `sections` and `comments` are blank, with a message saying which verdict to choose.
- low `Report/NameSections`: Both findings of the last review are put right, but in the new second step of the final approval, declining the form ends the report as `abandoned`. Its message offers no cancel and no way back, and never says that declining cancels, so a requester who picked 'Change named sections' by mistake, or who finds they want a new section and dismisses the form, loses the report. (it says: "The report ends approved, or abandoned when the requester cancels at the outline or at the final approval.") Suggested: Say in the NameSections message that declining the form cancels the report.
- low `Report/Tell`: Take a change round naming sections 1 and 2, where section 1 stops and section 2 is rewritten and accepted, so the run goes through `sectionMissing`. stopped.md still says of section 2 "accepted earlier; the changes last asked for may be missing", because the test is only `stopped.startsWith("Sections")` and membership in `redo`. All children finished on this route, so a named section without stopped/<n>.md was in fact revised and accepted. Suggested: Use the "may be missing" wording only when Sections lost a child (the `childFailed` route). On `sectionMissing`, report a named section that has no stopped/<n>.md as accepted with the changes.
- low `Section/Revise`: The revised event does not clear whyKept, which is optional in Revise's answer. If the writer kept the text in round one, then changed it in round two without returning whyKept, Review reads the old reason and is told the writer left the section unchanged. Suggested: Set whyKept to an empty string on the revised event.
- low `Report/NameSections`: Declining the NameSections form abandons the whole report, but its message never says so. A requester who chose changeSections and refuses this second form, meaning to go back or approve instead, ends the run as abandoned. (it says: "The report ends approved, or abandoned when the requester cancels at the outline or at the final approval.") Suggested: Say in the NameSections message that declining it cancels the report.

What the last round sent back was then checked by code only.

Open, each worth an issue:

- medium `Report/Sections`: The `childFailed` route leaves the process straight from Sections, bypassing Tell, while every other failure goes through it. If a Section child fails rather than ending, the run stops with no stopped.md and on an end the contract does not declare, although the accepted sections and possibly an earlier report.md already exist. Suggested: Route `childFailed` through a step that sets `stopped`, then to Tell, so the run ends as workStopped with stopped.md.
- low `Report/Sections`: If a Section child fails outright, `childFailed` leaves the process directly without passing through Tell. The run ends with no stopped.md and on an end Report does not declare, and after a final-approval round the old report.md is left with nothing saying it is unapproved. Suggested: Route Sections.childFailed to Tell, setting `stopped` on the way, as sectionStopped does.
- low `Report/ApproveOutline`: A comment given with the outline approval goes only into `sectionComments`, which Introduce does not read. A wish such as "state in the introduction that costs are out of scope" or "keep the whole report informal" never reaches the introduction or conclusion, and a later final-approval change overwrites it for redone sections too. (it says: "with an introduction and a conclusion written by the assistant") Suggested: Keep the approval comment in its own variable that Introduce and every section round, including redos, read.
- medium `Section/Review`: A section accepted as is with a note such as 'bullet 2 not covered' is later named for an unrelated change. Review gets no old notes and is told that any departure currentText already had is no fault (Draft is told the requester asked for it), so it passes and Publish overwrites notes/<number>.md with a blank. The gap stays in the text but disappears from the appendix. (it says: "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it.") Suggested: Pass the section's old notes into the redo, have Review keep those still true, and limit the exemption to departures the requester asked for.

## Findings

- untested `cover:Report/SectionsChildFailed`: no generated path sends sectionsChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- unchecked `needed:Section`: var sentRevise (Draft, Revise → Revise): no path checks it where it is used

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `approved` | `approved` | the shortest route to the end `approved` |
| `abandoned` | `abandoned` | the shortest route to the end `abandoned` |
| `approve-outline-sent-back` | `approved` | `ApproveOutline` sends `sentBack` back to `ProposeOutline` twice, the second round with the same answers |
| `judge-framing-named` | `approved` | `Judge` sends `framingNamed` back to `JoinSections` twice, the second round with the same answers |
| `name-sections-sections-named` | `approved` | `NameSections` sends `sectionsNamed` back to `Sections` twice, the second round with the same answers |
| `introduce-stopped` | `workStopped` | `IntroduceStopped` sends `introduceStopped` back to `Tell` once |
| `propose-outline-revised` | `approved` | the check sends a malformed answer back once: `ProposeOutline`, `Introduce` |
| `propose-outline-check-failed` | `workStopped` | `ProposeOutline` sends `checkFailed` |
| `propose-outline-failed` | `workStopped` | `ProposeOutline` sends `failed` |
| `approve-outline-abandoned` | `abandoned` | `ApproveOutline` sends `abandoned` |
| `approve-outline-abandoned-2` | `abandoned` | `ApproveOutline` sends `abandoned`, declined |
| `introduce-failed` | `workStopped` | `Introduce` sends `failed` |
| `judge-abandoned` | `abandoned` | `Judge` sends `abandoned` |
| `judge-abandoned-2` | `abandoned` | `Judge` sends `abandoned`, declined |
| `name-sections-abandoned` | `abandoned` | `NameSections` sends `abandoned`, declined |
| `approve-outline-outline-approved-sets` | `approved` | `ApproveOutline` sets `sectionComments` where `has(answer.comment)`, `framingComments` where `has(answer.comment)` |
| `approve-outline-abandoned-sets` | `abandoned` | `ApproveOutline` sets `outlineComments` where `has(answer.comment)` |
| `judge-sections-to-change-sets` | `approved` | `Judge` sets `sectionComments` where `has(answer.comment)` |
| `judge-sections-to-change-sets-2` | `approved` | `Judge` sets `sectionComments` where not `has(answer.comment)` |
| `judge-abandoned-sets` | `abandoned` | `Judge` sets `framingComments` where `has(answer.comment)` |
| `name-sections-sections-named-sets-2` | `approved` | `NameSections` sets `framingComments` where not `has(answer.framing)` |
| `section-review-accepted-as-is` | `approved` | one Section: loop `fixRounds` spent, `Review` sends `acceptedAsIs`, on the route of `approved` |
| `section-review-fixes-needed-twice` | `approved` | one Section: loop `fixRounds` taken twice, on the route of `approved` |
| `section-revise-kept-twice` | `approved` | one Section: `Revise` sends `kept` back to `Review` twice, on the route of `approved` |
| `section-draft-stopped-draft-stopped-elsewhere` | `workStopped` | one Section: `DraftStopped` sends `draftStopped`, on the route of `work-stopped` |
| `section-review-stopped-review-stopped-elsewhere` | `workStopped` | one Section: `ReviewStopped` sends `reviewStopped`, on the route of `work-stopped` |
| `section-revise-stopped-revise-stopped-elsewhere` | `workStopped` | one Section: `ReviseStopped` sends `reviseStopped`, on the route of `work-stopped` |
| `section-draft-revise` | `approved` | one Section: the check sends `Draft`'s malformed answer back once, on the route of `approved` |
| `section-review-revise` | `approved` | one Section: the check sends `Review`'s malformed answer back once, on the route of `approved` |
| `section-revise-revise` | `approved` | one Section: the check sends `Revise`'s malformed answer back once, on the route of `approved` |
| `approve-outline-sent-back-asked-again` | `approved` | `ApproveOutline` sends `sentBack` back to `ProposeOutline` twice, the second round with the same answers; asked again first (a needed answer left blank): `Brief`, `ApproveOutline` (speculative) |
| `judge-framing-named-asked-again` | `approved` | `Judge` sends `framingNamed` back to `JoinSections` twice, the second round with the same answers; asked again first (a needed answer left blank): `Judge` (speculative) |
| `name-sections-sections-named-asked-again` | `approved` | `NameSections` sends `sectionsNamed` back to `Sections` twice, the second round with the same answers; asked again first (a needed answer left blank): `NameSections` (speculative) |

Notes:
- path work-stopped dropped: not realizable by the generated data (Sections: Section has no end outside the join)
- path work-stopped-none dropped: not realizable by the generated data (Sections: Section has no end outside the join)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `i1` | A requester's brief lists ten questions, or none at all. Does the work start anyway, or does the brief go back to the requester? | It goes back to the requester; the outline starts only with a subject, an audience and one to eight questions. The text settles the upper limit ("up to eight questions"). The minimum of one is practice: the outline has "one section per question", so with no questions there would be nothing to write. | fact | Report/Brief: the answer `briefed` takes one to maxQuestions questions, else the form is asked again. |
| `i2` | At the outline, the requester comments: "drop section 3 and add one on costs". May their comments change the set of questions, or only the title, headings and bullet points? | Yes, their comments may change the set of questions. The assistant adds or drops a question together with its section, keeps one section per question and one to eight in all, and proposes the outline again. I choose this because the requester owns the brief, and outline approval is the cheapest point to correct its scope before any sections are written. | assume | Report/ProposeOutline: its check holds the questions of the brief while there are no comments, and only one to maxQuestions sections once there are. |
| `i3` | A section has been fixed for the second time. Does the reviewer check it once more before it is accepted as it is, or is it accepted straight after the second fix? | The reviewer checks it once more. If they accept it, no notes remain. Otherwise it is accepted as it is, their remaining notes are kept beside it and listed in the appendix, and there is no third fix. I choose this because "the reviewer's remaining notes" should describe the text as it actually ends up, not the version before the last fix. | assume | Section: the loop fixRounds on Review; the third review's notes go to remainingNotes and Publish hands them on. |
| `i4` | At the final approval, the requester asks for changes to section 2, which already used its two rounds of fixes. Does the writer start from the existing text, and does the section get two new rounds? | The writer revises the existing text according to the requester's comments, the reviewer also checks it against those comments, and the section gets two new rounds of fixes. New remaining notes replace the old ones. The text says those sections "go through step 3 again", which includes its two rounds. Starting from the existing text and reviewing against the comments is practice, not text. | fact | Report/Sections passes currentText and comments to a new Section run; Section/Review checks the comments; Publish replaces the notes. |
| `i5` | At the final approval, the requester is happy with every section but wants the introduction or the conclusion changed. What happens? | The assistant revises the introduction or conclusion according to the comments, assembles the report again and returns it to final approval. No section goes back to step 3. I choose this because the assistant writes those parts itself, and the requester needs a way to get them right short of cancelling. | assume | Report/Judge.framingNamed leads to Assemble; Introduce revises by framingComments. |
| `i6` | At the final approval, the requester asks for a new section, or for one to be removed. Does the report go back to the outline, or is this not possible at that point? | Not possible at that point. The approved outline stands, and the requester may ask for changes within existing sections, approve or cancel. A different set of sections needs a new report. I choose this because step 5 only provides for "changes to named sections", and the scope was agreed at outline approval. | assume | Report/NameSections.sectionsNamed takes only section numbers of the approved outline, else the form is asked again. |
| `i7` | The outline or the finished report is waiting for the requester, and they do not answer for weeks. Does the report stay open, or does it end by itself? | It stays open and waits without a time limit. Silence is neither approval nor cancellation, and only the requester's cancellation abandons it. I choose this because the text names cancellation as the only way to abandon ("abandoned when the requester cancels"). Reminders would be harmless but are not required. | assume | Report/ApproveOutline and Report/FinalApproval (Judge, NameSections) have no deadline. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- A requester who turns the brief down abandons the report.: There is nothing to work on yet, and the source names no other end without a report. (source: "abandoned when the requester cancels")
- The comments of one final approval go to every section named in it; each writer follows what concerns its own section.: The source has the requester name sections and ask for changes, not fill in one form per section. (source: "asks for changes to named sections")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Report/ProposeOutline` | assistant | normal | medium | `proposed` |
| `Report/Introduce` | assistant | normal | medium | `introduced` |
| `Section/Draft` | writer | normal | medium | `drafted` |
| `Section/Review` | reviewer | normal | medium | `passed`, `fixesNeeded` |
| `Section/Revise` | writer | normal | medium | `revised`, `kept` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 2030 lines of JSON; 2 process(es), 21 leaves (5 agent), 27 states with composites;
- library: 55 generated files, 15225 lines; 33 generated paths.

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
  Report->>Report_agent: ProposeOutline (audience, maxQuestions, outlineComments, questions, sections, subject, title)
  Report_agent-->>Report: ProposeOutline_rounds, acceptedSections, acceptedTitle, sections, title
  Report->>role_requester: ApproveOutline: asks approveOutline
  role_requester-->>Report: answers approveOutline
  Note over Report: again: ProposeOutline —failed→ ProposeOutlineStopped
  Note over Report: again: ApproveOutline —sentBack→ ProposeOutline
  Shared-->>Report: Sections reads sections/*.md
  loop each item of vars.sections
    Report->>+Section: Sections spawns Section (number, question, heading, bullets, audience, comments, currentText, subject, title)
      Note over Section: DraftAndReview
      Section->>Section_agent: Draft (section.md, audience, bullets, comments, currentText, heading, number, question, subject, title)
      Section_agent-->>Section: section.md, Draft_rounds, sentRevise
      Section->>Section_agent: Review (section.md, audience, bullets, comments, currentText, fixRounds, heading, keptReason, number, question, subject, title)
      Section_agent-->>Section: Review_rounds, fixRounds, remainingNotes, reviewNotes
      Section->>Section_agent: Revise (section.md, audience, bullets, comments, heading, number, question, reviewNotes, sentRevise, subject, title)
      Section_agent-->>Section: section.md, Revise_rounds, keptReason, sentRevise, whyKept
      Note over Section: again: Draft —failed→ DraftStopped
      Note over Section: again: Review —failed→ ReviewStopped
      Note over Section: again: Revise —revised→ Review
      Note over Section: again: Revise —kept→ Review
      Note over Section: again: Revise —failed→ ReviseStopped
      Section->>Shared: Publish writes sections/*.md
      Section->>Shared: Publish writes notes/*.md
      Section->>Shared: TellStop writes stopped/*.md
      Note over Section: again: DraftAndReview —acceptedAsIs→ Publish
      Note over Section: again: DraftAndReview —reviewStopped→ TellStop
      Note over Section: again: DraftAndReview —reviseStopped→ TellStop
    Section-->>-Report: accepted | sectionStopped (Sections joins)
  end
  Shared-->>Report: Tell reads sections/*.md
  Shared-->>Report: Tell reads stopped/*.md
  Note over Report: Assemble
  Shared-->>Report: JoinSections reads sections/*.md
  Report->>Report_agent: Introduce (body.md, audience, conclusion, framingComments, introduction, sections, subject, title)
  Report_agent-->>Report: Introduce_rounds, conclusion, introduction
  Shared-->>Report: Compose reads notes/*.md
  Note over Report: again: Introduce —failed→ IntroduceStopped
  Note over Report: FinalApproval
  Report->>role_requester: Judge: asks judge
  role_requester-->>Report: answers judge
  Report->>role_requester: NameSections: asks nameSections
  role_requester-->>Report: answers nameSections
  Note over Report: again: Sections —sectionMissing→ Tell
  Note over Report: again: Assemble —introduceStopped→ Tell
  Note over Report: again: SectionsChildFailed —sectionsChildFailed→ Tell
  Note over Report: again: FinalApproval —framingNamed→ Assemble
  Note over Report: again: FinalApproval —sectionsNamed→ Sections
```

