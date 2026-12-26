# MAPPING

Source rows quote the source as `model/model.json`'s inventory holds it. Processes: `TechnicalReport` (the report) and `WriteSection` (one child per section).

## Stages

| source | state | kind |
| --- | --- | --- |
| "A requester asks for a technical report on a subject" | `TechnicalReport/Brief` | a person's step (starts the run) |
| "The requester gives the subject, the audience, and up to eight questions the report must answer." | `TechnicalReport/Brief` | a person's step, re-asked until usable (one to `maxQuestions` questions) |
| "The assistant proposes an outline": "a title and one section per question (each section with a heading and two or three bullet points of what it will say)" | `TechnicalReport/Outline`, in `TechnicalReport/Outlining` | agent work, checked, bounded |
| (engine) the outline is shown to the requester as a file | `TechnicalReport/ComposeOutline` | code |
| "The requester approves the outline or sends it back with comments" | `TechnicalReport/ApproveOutline` | a person's decision with text |
| "Every section is written at the same time, each by its own writer (an AI agent)" | `TechnicalReport/WriteSections`, child `WriteSection` | per-item children, a parallel group and a join |
| "A section is first drafted" | `WriteSection/DraftSection` | agent work, checked, bounded |
| "then checked by a reviewer (another AI agent) against its bullet points and the audience": "the reviewer either accepts it or lists what to fix" | `WriteSection/ReviewSection` | agent work: a decision, checked |
| (engine) an accepted section and its remaining notes go to the shared data | `WriteSection/PublishSection` | code |
| "When every section is accepted" | `TechnicalReport/WriteSections` | a wait: the join |
| "the sections are joined in outline order under the title" | `TechnicalReport/ComposeReport`, in `TechnicalReport/Assembly` | code |
| "with an introduction and a conclusion written by the assistant" | `TechnicalReport/Assemble`, in `TechnicalReport/Assembly` | agent work, checked, bounded |
| "Remaining reviewer notes are listed in an appendix." | `TechnicalReport/ComposeReport` | code |
| "The requester approves the report or asks for changes to named sections" | `TechnicalReport/ApproveReport` | a person's decision with text |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| "the assistant revises it until it is approved" (moved: the revision is the same state as the proposal) | `ApproveOutline` `sendBack` to `Outline`, the comments as reason (loop, unbounded: the requester may approve or cancel) |
| "and the writer revises" | `ReviewSection` `fixAsked` back to `DraftSection` with the fixes (loop, bounded by `maxFixRounds`) |
| "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it" | `ReviewSection` `acceptedAsIs` to `PublishSection` (at `fixRounds >= maxFixRounds`, default 2: at most 3 drafts) |
| "only those sections go through step 3 again before the report is assembled again" | `ApproveReport` `changesAsked` to `WriteSections` (only `namedSections`), then `Assemble` and `ComposeReport` (loop, unbounded: the requester may approve or cancel). Comments per section: answer `data:change-requests` |
| "The report ends approved" | `ApproveReport` `approved` to the `approved` end. Required on every route in: the requester approved the assembled report |
| "abandoned when the requester cancels at the outline or at the final approval" | `ApproveOutline` `abandoned`, `ApproveReport` `abandoned` to the `abandoned` end. Required on every route in: the requester cancelled, and no report was approved |
| the requester cancels at the brief (assumed: `states:decline:Brief`) | `Brief` `abandoned` to the `abandoned` end |
| done when a section is accepted | `WriteSection` ends `sectionAccepted` after `PublishSection`: the text is written, and the reviewer accepted it or the rounds of fixes are spent with the remaining notes kept beside it |
| done when every section is accepted | `WriteSections` `sectionsAccepted` (the join checks every child ended `sectionAccepted`) |
| an unusable answer to a person's form | the form is asked again: `Brief`, `ApproveOutline`, `ApproveReport` (loops, unbounded: the requester may cancel) |
| an outline, introduction with conclusion, section or review fails its check | `revise` back to `Outline`, `Assemble`, `DraftSection` or `ReviewSection`; `checkFailed` on the third (loops, bounded) |
| an agent fails or runs out of time | `failed`, `timedOut` ends |
| a section's child ends other than `sectionAccepted` | `WriteSections` `childFailed` to the `childFailed` end |
| outside resources | none: the model names no outside system, so there is no fake |
| conflicts of the source | none found by the model |

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `TechnicalReport`) | `Brief`, `ApproveOutline`, `ApproveReport` | `briefed`, `abandoned`, `outlineApproved`, `sendBack`, `approved`, `changesAsked` |
| assistant | `Outline`, `Assemble` | (none: the check sends its states' events) |
| writer | `DraftSection` | (none: the check sends its state's events) |
| reviewer | `ReviewSection` | `accepted`, `fixAsked` |
| (check, decision, clock) | `Outline`, `Assemble`, `DraftSection`, `ReviewSection` | `outlined`, `framed`, `drafted`, `acceptedAsIs`, `revise`, `checkFailed`, `timedOut` |
| (handler, join) | `ComposeOutline`, `ComposeReport`, `PublishSection`, `WriteSections`, `Outline`, `Assemble`, `DraftSection`, `ReviewSection` | `outlineWritten`, `composed`, `sectionAccepted`, `sectionsAccepted`, `childFailed`, `failed` |

## Goals

- `TechnicalReport`'s outcome "the report is approved by the requester" (`approved`): `ApproveReport`; "or the requester cancelled and it is abandoned" (`abandoned`): `Brief`, `ApproveOutline`, `ApproveReport`. The other ends it can end on: `checkFailed` (`Outline`, `Assemble`, or a child's checks through `WriteSections`' `childFailed`), `failed` and `timedOut` (`Outline`, `Assemble`), `childFailed` (`WriteSections`).
- `Outlining`'s outcome "an approved outline with a title and one section per question": `Outline` (the outline), `ComposeOutline` (`outline.md`), `ApproveOutline` (the approval); "or the requester cancelled": `ApproveOutline`.
- `Assembly`'s outcome "`report.md` holds the title": `ComposeReport`; "an introduction … a conclusion": `Assemble`; "every section in outline order": `ComposeReport` from the children's shared data; "an appendix of remaining notes": `ComposeReport`.
- `WriteSection`'s outcome "the section's text is written": `DraftSection`; "the reviewer accepted it": `ReviewSection` (`accepted`); "or the rounds of fixes are done and the remaining notes are kept beside it": `ReviewSection` (`acceptedAsIs`), `PublishSection` (end `sectionAccepted`). It can also end on `checkFailed`, `failed`, `timedOut`.
