# MAPPING

The rows quote the source's words. Loops and ends follow the chart.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The requester gives the subject, the audience, and up to eight questions the report must answer." | `TechnicalReport/Brief` | a person's step, re-asked until subject, audience and one to eight questions are given |
| "The assistant proposes an outline" | `TechnicalReport/ProposeOutline` | agent work, checked, bounded |
| "a title and one section per question (each section with a heading and two or three bullet points of what it will say)" | `TechnicalReport/ProposeOutline` | agent work: the check of `proposed` holds the count of sections and of bullets |
| "The requester approves the outline or sends it back with comments" | `TechnicalReport/ApproveOutline` | a person's step, a decision (approve, send back, cancel) |
| "the assistant revises it until it is approved" | `TechnicalReport/ProposeOutline` | agent work on the comments (loop from `ApproveOutline`) |
| "Every section is written at the same time" "each by its own writer (an AI agent)" | `TechnicalReport/WriteSections`, child `SectionWriting` | per-item work, one child per section, a join |
| "A section is first drafted" | `SectionWriting/WriteSection` | agent work (writer), checked, bounded |
| "checked by a reviewer (another AI agent) against its bullet points and the audience" | `SectionWriting/ReviewSection` | agent work (reviewer), a decision |
| "the reviewer either accepts it or lists what to fix, and the writer revises" | `SectionWriting/ReviewSection`, `SectionWriting/WriteSection` | a decision and its revision loop |
| "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it" | `SectionWriting/ReviewSection` | a decision from the count of rounds (`acceptedAsIs`) |
| (engine) an accepted section and its notes are handed to the parent through shared data: "with the reviewer's remaining notes kept beside it" | `SectionWriting/PublishSection` | code |
| "When every section is accepted" | `TechnicalReport/WriteSections` | a wait: the join over the children |
| "the sections are joined in outline order under the title" | `TechnicalReport/JoinSections`, `TechnicalReport/AssembleReport` | code |
| "with an introduction and a conclusion written by the assistant" | `TechnicalReport/WriteIntroductionAndConclusion` | agent work, checked, bounded |
| "Remaining reviewer notes are listed in an appendix." | `TechnicalReport/AssembleReport` | code |
| "The requester approves the report or asks for changes to named sections" | `TechnicalReport/ApproveReport` | a person's step, a decision (approve, changes, cancel) |
| "only those sections go through step 3 again before the report is assembled again" | `TechnicalReport/WriteSections` | per-item work for the named sections only (loop from `ApproveReport`) |
| (engine) the phase of agreeing the outline: brief and approved outline | `TechnicalReport/Outline`, `TechnicalReport/OutlineAgreement` | composite states |
| (engine) the phase from the sections to the final answer | `TechnicalReport/Writing`, `TechnicalReport/Assemble` | composite states |
| (engine) the roots of the two processes | `TechnicalReport/TechnicalReport`, `SectionWriting/SectionWriting` | composite states |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| a brief with a blank subject or audience, no question, or more than eight | `Brief` is asked again (loop, unbounded: the requester may decline) |
| the requester declines the brief form | `Brief` `abandoned`, end `abandoned` (path `gen-abandoned-2`) |
| "sends it back with comments" | `ApproveOutline` `sentBack` back to `ProposeOutline` (loop, unbounded, "until it is approved"); a send-back without comments is asked again |
| the requester cancels or declines at the outline | `ApproveOutline` `abandoned`, end `abandoned` |
| "the reviewer either accepts it or lists what to fix" | `ReviewSection` `sendBack` back to `WriteSection` (loop, bounded by `maxFixRounds`, default 2) |
| fixes still listed after two rounds | `ReviewSection` `acceptedAsIs`: accepted, the notes of this last check kept |
| "asks for changes to named sections" | `ApproveReport` `changesAsked` back to `WriteSections` (loop, unbounded); no section named: asked again |
| the requester cancels or declines at the final approval | `ApproveReport` `abandoned`, end `abandoned` |
| an agent's work fails its check | `revise` back to the same state (`ProposeOutline`, `WriteIntroductionAndConclusion`, `WriteSection`, `ReviewSection`); `checkFailed` on the third (loop, bounded: 3 attempts) |
| an agent's work fails or runs out of time | `failed`, `timedOut` ends |
| a section child ends without `sectionAccepted` | `WriteSections` `childFailed`, end `childFailed` of `TechnicalReport` |
| "The report ends approved" | end `approved`: every route in passes `ApproveReport` `approved`, on an assembled report.md |
| "abandoned when the requester cancels" | end `abandoned`: every route in is a cancel or a declined form of the requester (`Brief`, `ApproveOutline`, `ApproveReport`) |
| the section's end | end `sectionAccepted` of `SectionWriting`: every route in passes `ReviewSection` (`accepted` or `acceptedAsIs`) and `PublishSection` |
| the ends the source does not name | `checkFailed`, `failed`, `timedOut` (both processes), `childFailed` (`TechnicalReport`) |
| outside resources | none: the source names no outside system, so there is no fake |
| conflicts in the source | none found; where a requested change conflicts with a bullet point, the requester's change wins (an assumption) |
| left out | only the source's title (line 1) |

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `TechnicalReport`) | `Brief`, `ApproveOutline`, `ApproveReport` | `briefed`, `abandoned`, `sentBack`, `outlineApproved`, `approved`, `changesAsked` |
| assistant | `ProposeOutline`, `WriteIntroductionAndConclusion` | `proposed`, `written` |
| writer | `WriteSection` | `drafted` |
| reviewer | `ReviewSection` | `accepted`, `sendBack` |
| (check, decision, clock) | `ProposeOutline`, `WriteIntroductionAndConclusion`, `WriteSection`, `ReviewSection` | `revise`, `checkFailed`, `acceptedAsIs`, `timedOut` |
| (handler, join) | `ProposeOutline`, `WriteSections`, `JoinSections`, `WriteIntroductionAndConclusion`, `AssembleReport`, `WriteSection`, `ReviewSection`, `PublishSection` | `failed`, `sectionsAccepted`, `childFailed`, `joined`, `assembled`, `sectionAccepted` |

## Goals

- `TechnicalReport`'s outcome "the report is approved by the requester" (`approved`): `ApproveReport`; "abandoned because the requester cancelled" (`abandoned`): `Brief`, `ApproveOutline`, `ApproveReport`. Its other ends: `checkFailed` (`ProposeOutline`, `WriteIntroductionAndConclusion`), `failed` and `timedOut` (the same agent states), `childFailed` (`WriteSections`).
- `Outline`'s outcome "an approved outline with a title and one section per question, each with a heading and two or three bullet points": `ProposeOutline` (the content), `ApproveOutline` (the approval); the brief it rests on: `Brief`.
- `OutlineAgreement`'s outcome "the requester approved the outline": `ApproveOutline`.
- `Writing`'s outcome "the requester approved the assembled report report.md": `AssembleReport` (the file), `ApproveReport` (the approval); the accepted sections: `WriteSections`.
- `Assemble`'s outcome "report.md holds the assembled report": `JoinSections` (the sections in order), `WriteIntroductionAndConclusion` (introduction and conclusion), `AssembleReport` (report.md and the appendix).
- `SectionWriting`'s outcome "the accepted text is in the shared data as sections/<n>.md, the remaining notes as sections/<n>-notes.md": `WriteSection` (the text), `ReviewSection` (the acceptance and notes), `PublishSection` (the two entries). Its ends: `sectionAccepted`, `checkFailed`, `failed`, `timedOut`.
