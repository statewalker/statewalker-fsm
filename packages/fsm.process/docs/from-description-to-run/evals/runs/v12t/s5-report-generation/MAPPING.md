# MAPPING

## Stages

| source | state | kind |
| --- | --- | --- |
| "A requester asks for a technical report on a subject." | `TechnicalReport/TechnicalReport` | the root: the whole report |
| "The requester gives the subject, the audience, and up to eight questions the report must answer." | `TechnicalReport/GiveBrief` | a person's step, asked again until the brief is valid (at least one question, at most `maxQuestions` = 8) |
| "The assistant proposes an outline" with "The requester approves the outline or sends it back with comments; the assistant revises it until it is approved." | `TechnicalReport/Outline` | a composite holding the outline loop |
| "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)." | `TechnicalReport/WriteOutline` | agent work, checked, 3 tries |
| "The requester approves the outline or sends it back with comments" | `TechnicalReport/ApproveOutline` | a person's decision |
| "the assistant revises it until it is approved" | `TechnicalReport/WriteOutline` | agent work: the `sentBack` route, with the comments |
| "Every section is written at the same time, each by its own writer (an AI agent)." | `TechnicalReport/WriteSections` | per-item work: one `SectionWriting` child per outline section |
| "A section is first drafted, then checked by a reviewer" (the section's process) | `SectionWriting/SectionWriting` | the child process of one section |
| "A section is first drafted" and "the writer revises" | `SectionWriting/WriteSection` | agent work, checked, 3 tries |
| "checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `SectionWriting/ReviewSection` | a decision by an agent |
| "with the reviewer's remaining notes kept beside it" | `SectionWriting/PublishSection` | (engine) writes the accepted section and its remaining notes to the run's shared data |
| "When every section is accepted" | `TechnicalReport/WriteSections` | a wait: the join of the children |
| "the sections are joined in outline order under the title" | `TechnicalReport/JoinSections` | (engine) joins the sections into `sections.md` in outline order; the title is added by `AssembleReport` |
| "with an introduction and a conclusion written by the assistant" | `TechnicalReport/WriteIntroductionAndConclusion` | agent work, checked, 3 tries |
| "Remaining reviewer notes are listed in an appendix." | `TechnicalReport/AssembleReport` | (engine) writes `report.md`: title, introduction, sections, conclusion, appendix when notes remain |
| "The requester approves the report or asks for changes to named sections" | `TechnicalReport/ApproveReport` | a person's decision |
| "only those sections go through step 3 again before the report is assembled again" | `TechnicalReport/WriteSections` | per-item work: the sections not named are skipped; the named ones get their current text and the changes; then `JoinSections`, the introduction and conclusion, and `AssembleReport` run again |

## Done when

| source | state | kind |
| --- | --- | --- |
| "up to eight questions the report must answer" | `TechnicalReport/GiveBrief` | checked by the guard of `briefGiven` |
| "a title and one section per question" with "two or three bullet points" | `TechnicalReport/WriteOutline` | checked by the guard of `outlined` (also: distinct headings) |
| A section holds text and no heading of its own | `SectionWriting/WriteSection` | (engine) checked by the guard of `drafted` |
| "the reviewer either accepts it or lists what to fix" | `SectionWriting/ReviewSection` | `fixesListed` needs at least one non-empty note |
| "When every section is accepted" | `TechnicalReport/WriteSections` | `sectionsAccepted` needs every child ended `sectionAccepted` |
| "an introduction and a conclusion" | `TechnicalReport/WriteIntroductionAndConclusion` | checked by the guard of `framingWritten` |
| Named sections and the changes asked for | `TechnicalReport/ApproveReport` | checked by the guard of `changesAsked`: each named heading is in the outline, the changes are not empty |

## Otherwise

| source | state | kind |
| --- | --- | --- |
| "or sends it back with comments" | `TechnicalReport/ApproveOutline` | `sentBack` to `WriteOutline` |
| "or lists what to fix, and the writer revises" | `SectionWriting/ReviewSection` | `fixesListed` to `WriteSection` |
| "After two rounds of fixes the section is accepted as it is" | `SectionWriting/ReviewSection` | `acceptedAsIs` to `PublishSection`, on the last review's notes |
| "or asks for changes to named sections" | `TechnicalReport/ApproveReport` | `changesAsked` to `WriteSections` |
| "the requester cancels at the outline or at the final approval" | `TechnicalReport/ApproveOutline`, `TechnicalReport/ApproveReport` | `abandoned` to the end `abandoned` |
| Declining the brief (not in the source; assumed) | `TechnicalReport/GiveBrief` | `abandoned` to the end `abandoned` |
| A written output fails its check | `TechnicalReport/WriteOutline`, `SectionWriting/WriteSection`, `SectionWriting/ReviewSection`, `TechnicalReport/WriteIntroductionAndConclusion` | (engine) `revise` to the same state; the third failure is `checkFailed` |
| The agent's work fails or runs out of time | the four agent states above | (engine) `failed` or `timedOut` |
| A section's child does not end accepted | `TechnicalReport/WriteSections` | (engine) `childFailed` |

## Ends

| source | state | kind |
| --- | --- | --- |
| "The report ends approved" | `approved` (`TechnicalReport/ApproveReport`) | requires the requester's approval of the assembled report |
| "or abandoned when the requester cancels at the outline or at the final approval" | `abandoned` (`TechnicalReport/GiveBrief`, `TechnicalReport/ApproveOutline`, `TechnicalReport/ApproveReport`) | requires a cancellation; `cancelledAt` records where |
| A section accepted | `sectionAccepted` (`SectionWriting/PublishSection`) | requires the text written, and the reviewer's acceptance or two rounds of fixes done |
| (engine) the work fails | `failed` | `TechnicalReport` and `SectionWriting` |
| (engine) a check fails a third time | `checkFailed` | `TechnicalReport` and `SectionWriting` |
| (engine) the work runs out of time | `timedOut` | `TechnicalReport` and `SectionWriting` |
| (engine) a section's child ends otherwise than accepted | `childFailed` | `TechnicalReport` |

## Loops

| source | state | kind |
| --- | --- | --- |
| "the assistant revises it until it is approved" | `TechnicalReport/ApproveOutline` back to `TechnicalReport/WriteOutline` | no bound, as the source says; the requester may cancel |
| "After two rounds of fixes" | `SectionWriting/ReviewSection` back to `SectionWriting/WriteSection` | 2 rounds of fixes (`maxFixRounds`), so at most 3 reviews |
| "only those sections go through step 3 again" | `TechnicalReport/ApproveReport` back to `TechnicalReport/WriteSections` | no bound, as the source says; the requester may cancel |
| A written output that fails its check | each agent state back to itself | (engine) 3 tries |

## Outside resources and conflicts

The source names no outside system, so there is no fake. No conflict between rules of the source was found.

## Out of scope

No sentence of the source is left out.

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: TechnicalReport) | `GiveBrief`, `ApproveOutline`, `ApproveReport` | `briefGiven`, `sentBack`, `outlineApproved`, `approved`, `changesAsked`, `abandoned` |
| assistant | `WriteOutline`, `WriteIntroductionAndConclusion` | none: the check reports its work |
| writer | `WriteSection` | none: the check reports its work |
| reviewer | `ReviewSection` | `accepted`, `fixesListed` |
| (check, decision, clock) | `WriteOutline`, `WriteSection`, `ReviewSection`, `WriteIntroductionAndConclusion` | `outlined`, `drafted`, `framingWritten`, `acceptedAsIs`, `revise`, `checkFailed` |
| (handler, join) | `WriteSections`, `JoinSections`, `AssembleReport`, `PublishSection` | `sectionsAccepted`, `childFailed`, `sectionsJoined`, `assembled`, `sectionAccepted`, `failed`, `timedOut` |

## Goals

- `TechnicalReport`: the brief (subject, audience, questions) comes from `GiveBrief`.
- `TechnicalReport`: the approved outline comes from `Outline`.
- `TechnicalReport`: the accepted sections and their remaining notes come from `WriteSections`, joined by `JoinSections`.
- `TechnicalReport`: the introduction and conclusion come from `WriteIntroductionAndConclusion`.
- `TechnicalReport`: the report comes from `AssembleReport`.
- `TechnicalReport`: the approval, or the cancellation recorded in `cancelledAt`, comes from `ApproveReport`, `ApproveOutline` or `GiveBrief`.
- `TechnicalReport` can end on `approved`, `abandoned`, `failed`, `checkFailed`, `timedOut`, `childFailed`.
- `Outline`: the proposed title and sections come from `WriteOutline`.
- `Outline`: the requester's approval comes from `ApproveOutline`.
- `SectionWriting`: the section's text comes from `WriteSection`.
- `SectionWriting`: the verdict and the remaining notes come from `ReviewSection`.
- `SectionWriting`: the published section and notes come from `PublishSection`.
