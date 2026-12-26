# MAPPING

Processes: `TechnicalReport` (the root) and `ReportSection` (one child per section). Quotes are the source's words as the model records them.

## Stages

| source | state | kind |
| --- | --- | --- |
| "asks for a technical report on a subject"; "The requester gives the subject, the audience, and up to eight questions the report must answer." | `TechnicalReport/GiveBrief` | a person's step |
| "The assistant proposes an outline", "a title and one section per question (each section with a heading and two or three bullet points of what it will say)" | `TechnicalReport/ProposeOutline` | agent work, checked, bounded |
| "The requester approves the outline or sends it back with comments" | `TechnicalReport/ApproveOutline` | a person's step, a decision |
| "Every section is written at the same time", "each by its own writer (an AI agent)", "When every section is accepted" | `TechnicalReport/WriteSections` (child `ReportSection`) | parallel group of per-item children, a wait on a join |
| "A section is first drafted", "and the writer revises" | `ReportSection/DraftSection` | agent work, checked, bounded |
| "then checked by a reviewer (another AI agent) against its bullet points and the audience", "the reviewer either accepts it or lists what to fix" | `ReportSection/ReviewSection` | agent work, a decision |
| (engine) serves "with the reviewer's remaining notes kept beside it": writes the accepted text and its notes file to shared data | `ReportSection/PublishSection` | code |
| (engine) serves "the sections are joined in outline order under the title": writes `sections.md` and `appendix.md` | `TechnicalReport/JoinSections` | code |
| "with an introduction and a conclusion written by the assistant" | `TechnicalReport/WriteIntroAndConclusion` | agent work, checked, bounded |
| "the sections are joined in outline order under the title", "Remaining reviewer notes are listed in an appendix." | `TechnicalReport/AssembleReport` | code |
| "The requester approves the report or asks for changes to named sections" | `TechnicalReport/ApproveReport` | a person's step, a decision |

## Done when, checked where

| done when | checking state | events |
| --- | --- | --- |
| subject and audience given, one to `maxQuestions` (8) questions | `GiveBrief` | `given`; an answer that misses this is asked again |
| `outline.json` has a title, one section per question, unique ids, a heading and two or three bullets each | `ProposeOutline` | `proposed`, else `revise` |
| a comment is given when the outline is sent back | `ApproveOutline` | `sendBack` |
| `section.md` holds text | `DraftSection` | `drafted`, else `revise` |
| the verdict is accept, or fixes with at least one item | `ReviewSection` | `accepted`, `fixesAsked`, `acceptedAsIs`, else `revise` |
| the section's text and notes are in shared data | `PublishSection` | `sectionAccepted` |
| every child ended `sectionAccepted` | `WriteSections` | `sectionsAccepted`, else `childFailed` |
| `sections.md` is written | `JoinSections` | `joined` |
| `introduction.md` and `conclusion.md` hold text | `WriteIntroAndConclusion` | `written`, else `revise` |
| `report.md` is written | `AssembleReport` | `assembled` |
| changes name at least one section of the outline by id and say what to change | `ApproveReport` | `changesAsked` |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| the requester cancels or declines at the brief (the source names only the outline and the final approval) | `GiveBrief` `abandoned` to the `abandoned` end |
| the requester cancels at the outline or at the final approval | `ApproveOutline` or `ApproveReport` `abandoned` to the `abandoned` end |
| "sends it back with comments", "the assistant revises it until it is approved" | `ApproveOutline` `sendBack` to `ProposeOutline`; loop with no count bound, left by `approved` or `abandoned` |
| the reviewer lists what to fix and fewer than two rounds are done | `ReviewSection` `fixesAsked` to `DraftSection`; loop bounded by `maxFixRounds` = 2 (at most three drafts) |
| "After two rounds of fixes the section is accepted as it is" | `ReviewSection` `acceptedAsIs` to `PublishSection`, the last fixes kept as the remaining notes |
| "asks for changes to named sections", "only those sections go through step 3 again before the report is assembled again" | `ApproveReport` `changesAsked` to `WriteSections`; only the named sections are written again, then `JoinSections`, `WriteIntroAndConclusion`, `AssembleReport`; loop with no count bound, left by `approved` or `abandoned` |
| an outline, section, review, introduction or conclusion fails its check | `revise` back to the same state (loop, at most 3 rounds); then `checkFailed` |
| the work fails | `failed` end |
| a section's process ends without an accepted text | `WriteSections` `childFailed` to the `childFailed` end |
| end `approved`: "The report ends approved" | only route in: `ApproveReport` `approved`, so the requester approved `report.md` |
| end `abandoned`: "abandoned when the requester cancels at the outline or at the final approval" | every route in is the requester's cancel or declined form, at `GiveBrief`, `ApproveOutline` or `ApproveReport` |
| end `sectionAccepted` of `ReportSection` | only route in: `PublishSection`, after `accepted` or `acceptedAsIs` |

## Outside resources and conflicts

| row | note |
| --- | --- |
| outside resources | none: the source names no outside system, so there is no fake |
| conflicts | none recorded by the model |

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `TechnicalReport`) | `GiveBrief`, `ApproveOutline`, `ApproveReport` | `given`, `abandoned`, `approved`, `sendBack`, `changesAsked` |
| assistant | `ProposeOutline`, `WriteIntroAndConclusion` | none of its own: the check sends the result of its work |
| writer | `DraftSection` | none of its own: the check sends the result of its work |
| reviewer | `ReviewSection` | `accepted`, `fixesAsked` |
| (check, decision, clock) | `ProposeOutline`, `DraftSection`, `ReviewSection`, `WriteIntroAndConclusion` | `proposed`, `drafted`, `written`, `acceptedAsIs`, `revise`, `checkFailed`, `failed` |
| (handler, join) | `WriteSections`, `JoinSections`, `AssembleReport`, `PublishSection` | `sectionsAccepted`, `childFailed`, `joined`, `assembled`, `sectionAccepted` |

## Goals

- `TechnicalReport`'s outcome "report.md is approved by the requester" (`approved`): `ApproveReport`, over the file `AssembleReport` writes.
- Its brief (subject, audience, questions): `GiveBrief`. Its outline: `ProposeOutline` and `ApproveOutline`.
- Its accepted sections: `WriteSections` with the `ReportSection` children, joined by `JoinSections`.
- Its introduction and conclusion: `WriteIntroAndConclusion`.
- "unless the report is abandoned" (`abandoned`): `GiveBrief`, `ApproveOutline`, `ApproveReport`.
- A check failing a third time, so no report (`checkFailed`): `ProposeOutline`, `WriteIntroAndConclusion`.
- The work failing, so no report (`failed`): `ProposeOutline`, `WriteIntroAndConclusion`, `AssembleReport`.
- A section without an accepted text (`childFailed`): `WriteSections`.
- `ReportSection`'s outcome "the accepted text is in shared data, with the reviewer's remaining notes beside it" (`sectionAccepted`): `DraftSection` (the text), `ReviewSection` (the verdict and notes), `PublishSection` (the shared data). Without it the child ends `checkFailed` or `failed`.
