# MAPPING

The source is "Writing a technical report". Each row quotes it. Processes: `TechnicalReport` (the root) and `SectionWriting` (one child per section). Phases that group states: `TechnicalReport/Outlining`, `TechnicalReport/AgreeOutline`, `TechnicalReport/Drafting`, `TechnicalReport/Finalising`, `TechnicalReport/Assemble`.

## Stages

| source | state | kind |
| --- | --- | --- |
| "A requester asks for a technical report on a subject." | `TechnicalReport/TechnicalReport`, `TechnicalReport/GiveBrief` | the root; the run starts with the requester's brief |
| "The requester gives the subject, the audience, and up to eight questions the report must answer." | `TechnicalReport/GiveBrief` | a person's step, re-asked until valid (`briefGiven`) |
| "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)." | `TechnicalReport/ProposeOutline` | agent work, checked, bounded (`outlineProposed`) |
| "The requester approves the outline or sends it back with comments" | `TechnicalReport/ApproveOutline` | a person's decision (`outlineApproved`, `sentBack`) |
| "the assistant revises it until it is approved" | `TechnicalReport/ApproveOutline`, `TechnicalReport/ProposeOutline` | a loop through `sentBack` |
| (engine) the outline is proposed and agreed: "The assistant proposes an outline ... until it is approved" | `TechnicalReport/Outlining`, `TechnicalReport/AgreeOutline` | phase grouping |
| "Every section is written at the same time, each by its own writer (an AI agent)." | `TechnicalReport/WriteSections`, child `SectionWriting/SectionWriting` | per-item children, a join (`sectionsWritten`, `childFailed`) |
| "A section is first drafted" | `SectionWriting/DraftSection` | agent work, checked, bounded (`drafted`) |
| "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `SectionWriting/ReviewSection` | agent decision (`sectionAccepted`, `toFix`) |
| "and the writer revises" | `SectionWriting/DraftSection` | agent work, entered again by `toFix` |
| "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it." | `SectionWriting/ReviewSection` | a decision from data (`keptAsIs`) |
| (engine) the accepted section reaches the parent: "with the reviewer's remaining notes kept beside it" | `SectionWriting/PublishSection` | code: writes the section to shared data |
| "When every section is accepted" | `TechnicalReport/CollectSections` | a join, then code that collects the sections in outline order (`sectionsAccepted`) |
| (engine) writing and collecting the sections: "Every section is written" | `TechnicalReport/Drafting` | phase grouping |
| "with an introduction and a conclusion written by the assistant" | `TechnicalReport/WriteIntroductionAndConclusion` | agent work, checked, bounded (`introduced`) |
| "the sections are joined in outline order under the title" and "Remaining reviewer notes are listed in an appendix." | `TechnicalReport/AssembleReport` | code (`assembled`) |
| (engine) the two parts of step 4: "with an introduction and a conclusion" | `TechnicalReport/Assemble` | phase grouping |
| "The requester approves the report or asks for changes to named sections" | `TechnicalReport/ApproveReport` | a person's decision (`approved`, `changesAsked`) |
| "only those sections go through step 3 again before the report is assembled again" | `TechnicalReport/ApproveReport`, `TechnicalReport/WriteSections` | a loop through `changesAsked`; `sectionsToWrite` names the sections |
| (engine) assembling and approving: "before the report is assembled again" | `TechnicalReport/Finalising` | phase grouping |

## Done when

| source | checking state |
| --- | --- |
| the brief has a subject, an audience and at most "up to eight questions" | `GiveBrief`, `briefGiven` (`maxQuestions`, at least one question) |
| "a title and one section per question ... two or three bullet points" | `ProposeOutline`, `outlineProposed` |
| the section's text is written, without repeating its heading | `DraftSection`, `drafted` |
| the reviewer "either accepts it or lists what to fix" | `ReviewSection`: `sectionAccepted` has no fixes, `toFix` and `keptAsIs` have at least one |
| "When every section is accepted" | `WriteSections` (`sectionsWritten`), `CollectSections` |
| "an introduction and a conclusion" | `WriteIntroductionAndConclusion`, both files not empty |
| the report is assembled | `AssembleReport`, `report.md` not empty |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| an unusable brief | `GiveBrief` asks again (unbounded: the requester may decline) |
| the requester cancels at the brief | `abandoned`; path `decline-give-brief` `GiveBrief:abandoned` |
| "abandoned when the requester cancels at the outline" | `ApproveOutline` `abandoned` (the form declined); path `decline-approve-outline` `ApproveOutline:abandoned` |
| "or at the final approval" | `ApproveReport` `abandoned` (declined, or decision cancel); path `invalid-then-cancel` `ApproveReport:abandoned` |
| end `abandoned` requires | on every route in, the requester's last reply is a cancel |
| end `approved` requires: "The report ends approved" | only `ApproveReport` `approved`, on an assembled report |
| end `sectionAccepted` requires | `PublishSection`, after `ReviewSection` `sectionAccepted` or `keptAsIs`; the text is published with the remaining notes |
| an invalid reply on the outline or the report | the same form is asked again; path `invalid-then-cancel` `ApproveOutline:reask` |
| loop: outline sent back | `sentBack` to `ProposeOutline`, comments kept; unbounded, ends on approval or cancel; path `outline-repeat` |
| loop: review and fix | `toFix` to `DraftSection`, at most `maxFixRounds` = 2; then `keptAsIs`; path `kept-as-is` `root.1/ReviewSection:keptAsIs` |
| loop: changes to named sections | `changesAsked` to `WriteSections`; unbounded, ends on approval or cancel; path `report-repeat` |
| an agent's result fails its check | `revise` back to the same state (`ProposeOutline`, `DraftSection`, `ReviewSection`, `WriteIntroductionAndConclusion`); `checkFailed` on the 3rd try (`maxTries`); path `bound-propose-outline` `ProposeOutline:checkFailed` |
| an agent fails or runs out of time | `failed`, `timedOut` ends |
| a section's child ends other than accepted | `childFailed` end of `TechnicalReport`; path `section-failed` `WriteSections:childFailed` |
| conflict: "lists what to fix, and the writer revises" against "After two rounds of fixes the section is accepted as it is" | the two-round rule wins |
| conflict: "revises it until it is approved" against "when the requester cancels at the outline" | the cancel rule wins: the loop ends on approval or cancel |
| outside resources | none: the source names no outside system, so there is no fake |
| out of scope | the title line "Writing a technical report" (a heading, not a stage) |

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `TechnicalReport`) | `GiveBrief`, `ApproveOutline`, `ApproveReport` | `briefGiven`, `abandoned`, `outlineApproved`, `sentBack`, `changesAsked`, `approved` |
| assistant | `ProposeOutline`, `WriteIntroductionAndConclusion` | `outlineProposed`, `introduced` |
| writer | `DraftSection` | `drafted` |
| reviewer | `ReviewSection` | `sectionAccepted` (`ReviewSection`), `toFix` |
| (check, decision, clock) | `ProposeOutline`, `DraftSection`, `ReviewSection`, `WriteIntroductionAndConclusion`, `CollectSections`, `AssembleReport`, `PublishSection` | `revise`, `checkFailed`, `keptAsIs`, `sectionsAccepted`, `assembled`, `sectionAccepted` (`PublishSection`) |
| (handler, join) | `WriteSections` | `sectionsWritten`, `childFailed` |

## Goals

- `TechnicalReport`'s outcome "approved by the requester" (`approved`): `ApproveReport`, on the report from `AssembleReport`; "abandoned on the requester's cancel" (`abandoned`): `GiveBrief`, `ApproveOutline`, `ApproveReport`. Other ends: `checkFailed` (`ProposeOutline`, `WriteIntroductionAndConclusion` on the 3rd try), `childFailed` (`WriteSections`), `failed` and `timedOut` (an agent state).
- `Outlining`'s outcome "an outline the requester approved, or abandoned": `GiveBrief` and the child `AgreeOutline`.
- `AgreeOutline`'s outcome "an approved outline with a title and one section per question, or cancelled": `ProposeOutline` (the outline), `ApproveOutline` (the verdict).
- `Drafting`'s outcome "every section accepted, remaining notes beside each kept as is": `WriteSections` (the children), `CollectSections` (`acceptedSections`).
- `Finalising`'s outcome "approved, changes asked or abandoned": `Assemble`, `ApproveReport`.
- `Assemble`'s outcome "`report.md` holds title, introduction, sections, conclusion, appendix": `WriteIntroductionAndConclusion`, `AssembleReport`.
- `SectionWriting`'s outcome "the section is accepted and published with its remaining notes" (`sectionAccepted`): `DraftSection` (text), `ReviewSection` (verdict, notes), `PublishSection`. Other ends: `checkFailed`, `failed`, `timedOut`.
