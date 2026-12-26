# MAPPING

The process "report writing", as the model's inventory quotes it. `ReportWriting` is the root; `SectionWriting` runs once per section as its child.

## Stages

| source | state | kind |
| --- | --- | --- |
| "A requester asks for a technical report on a subject." / "The requester gives the subject, the audience, and up to eight questions the report must answer." | `ReportWriting/GiveBrief` | a person's step |
| "The assistant proposes an outline" | `ReportWriting/ProposeOutline` | agent work, checked, at most three tries |
| "The requester approves the outline or sends it back with comments" | `ReportWriting/ApproveOutline` | a person's step: a decision |
| "the assistant revises it until it is approved" | `ReportWriting/ProposeOutline` | agent work (loop from `ReportWriting/ApproveOutline`) |
| "Every section is written at the same time, each by its own writer" | `ReportWriting/WriteSections`, child `SectionWriting` | a parallel group, one child per section |
| "A section is first drafted" | `SectionWriting/WriteSection` | agent work, checked, at most three tries |
| "then checked by a reviewer (another AI agent) against its bullet points and the audience" | `SectionWriting/ReviewSection` | agent work: a decision |
| "lists what to fix, and the writer revises" | `SectionWriting/WriteSection` | agent work (loop from `SectionWriting/ReviewSection`) |
| (engine) "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it.": the text and notes go to shared data | `SectionWriting/Publish` | code |
| "When every section is accepted" | `ReportWriting/WriteSections` | a wait (join of the children) |
| "the sections are joined in outline order under the title" | `ReportWriting/JoinSections` | code |
| "with an introduction and a conclusion written by the assistant" | `ReportWriting/WriteFrame` | agent work, checked, at most three tries |
| "Remaining reviewer notes are listed in an appendix." (with the joining under the title) | `ReportWriting/AssembleReport` | code |
| "The requester approves the report or asks for changes to named sections" | `ReportWriting/ApproveReport` | a person's step: a decision |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| moved: the join of the sections | the source joins them in one sentence with the title; the chart first joins them into `sections.md` (`ReportWriting/JoinSections`), so that the assistant can read them for the introduction and conclusion, then writes the report (`ReportWriting/AssembleReport`) |
| done when the brief is given | `ReportWriting/GiveBrief` `briefGiven`: subject, audience, one to `maxQuestions` (8) questions |
| done when the outline is well formed | `ReportWriting/ProposeOutline` `proposed`: a title, one section per question, distinct headings, two or three bullets each |
| done when the outline is decided | `ReportWriting/ApproveOutline` `approved`, `sendBack` (comments required) or `abandoned` |
| done when a section is written | `SectionWriting/WriteSection` `written`: the section's exact heading is in `section.md` |
| done when a section is reviewed | `SectionWriting/ReviewSection` `accepted` (no notes) or `fixesListed` (at least one note) |
| done when every section is accepted | `ReportWriting/WriteSections` `sectionsAccepted`; the joined file checked by `ReportWriting/JoinSections` `sectionsJoined` |
| done when the frame is written | `ReportWriting/WriteFrame` `framed`: both files hold text |
| done when the report exists | `ReportWriting/AssembleReport` `assembled` |
| done when the report is decided | `ReportWriting/ApproveReport` `approved`, `changesAsked` or `abandoned` |
| otherwise: unusable form input | the form is asked again (`reask`); path `reask` |
| otherwise: a check fails | `revise` back to the same state (`ReportWriting/ProposeOutline`, `ReportWriting/WriteFrame`, `SectionWriting/WriteSection`, `SectionWriting/ReviewSection`) |
| otherwise: a third failed check | `checkFailed` end; path `bound-propose-outline` |
| otherwise: agent work fails or runs out of time | `failed`, `timedOut` ends |
| otherwise: a section's child ends without an accepted section | `ReportWriting/WriteSections` `childFailed` to the `childFailed` end; no path takes it |
| otherwise: the outline is sent back | `sendBack` to `ReportWriting/ProposeOutline`; paths `sendback-propose-outline`, `outline-repeat` |
| otherwise: fixes listed after two rounds | `SectionWriting/ReviewSection` `acceptedAsIs`, on to `SectionWriting/Publish`; path `section-bound` |
| otherwise: changes to named sections | `changesAsked` to `ReportWriting/WriteSections`: only the named sections are written and reviewed again, then the report is reassembled; path `report-repeat` |
| otherwise: the requester cancels or declines a form | `abandoned` end; paths `decline-give-brief`, `cancel-outline`, `cancel-report` |
| end `approved` | every route in passes `ReportWriting/ApproveReport` `approved`: `report.md` holds the assembled report and the verdict is approve |
| end `abandoned` | routes in: `ReportWriting/GiveBrief`, `ReportWriting/ApproveOutline`, `ReportWriting/ApproveReport`; the model requires the status to name the state of the cancel |
| end `sectionAccepted` | every route in passes `SectionWriting/Publish`: the section's text and its remaining notes (empty when accepted) are in shared data |
| loop: outline revision | `ReportWriting/ApproveOutline` to `ReportWriting/ProposeOutline`, unbounded ("until it is approved"; the requester may cancel) |
| loop: review and revise | `SectionWriting/ReviewSection` to `SectionWriting/WriteSection`, at most `maxFixRounds` (2) rounds of fixes, three reviews |
| loop: changes to the report | `ReportWriting/ApproveReport` to `ReportWriting/WriteSections`, unbounded (the requester may approve or cancel) |
| outside resources | none: the model names no outside system, so there is no fake |
| conflicts | none found in the model |

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `ReportWriting`) | `GiveBrief`, `ApproveOutline`, `ApproveReport` | `briefGiven`, `abandoned`, `approved`, `sendBack`, `changesAsked` |
| assistant | `ProposeOutline`, `WriteFrame` | `proposed`, `framed` |
| writer | `WriteSection` | `written` |
| reviewer | `ReviewSection` | `accepted`, `fixesListed` |
| (check, decision, clock) | `GiveBrief`, `ApproveOutline`, `ApproveReport`, `ProposeOutline`, `WriteFrame`, `WriteSection`, `ReviewSection` | `reask`, `revise`, `checkFailed`, `failed`, `acceptedAsIs` |
| (handler, join) | `WriteSections`, `JoinSections`, `AssembleReport`, `Publish` | `sectionsAccepted`, `childFailed`, `sectionsJoined`, `assembled`, `sectionAccepted` |

## Goals

- `ReportWriting`'s outcome "report.md holds the report the requester approved" (`approved`): `ApproveReport` (the approval), `AssembleReport` (the file).
- The brief is recorded: `GiveBrief`. The outline is approved: `ProposeOutline`, `ApproveOutline`.
- Every section has an accepted text: `WriteSections` and its `SectionWriting` children; joined in outline order: `JoinSections`.
- The introduction and conclusion are written: `WriteFrame`. The remaining notes are in the appendix: `AssembleReport`.
- "The requester cancelled" (`abandoned`): `GiveBrief`, `ApproveOutline`, `ApproveReport`.
- "A check failed three times" (`checkFailed`): `ProposeOutline`, `WriteFrame`. "The work failed or timed out" (`failed`, `timedOut`): the agent states.
- "A section was not accepted" (`childFailed`): `WriteSections`.
- `SectionWriting`'s outcome "the accepted text is in shared data with any remaining notes" (`sectionAccepted`): `WriteSection`, `ReviewSection`, `Publish`.
