# MAPPING

Source: "Writing a technical report". Root process `TechnicalReport/TechnicalReport`; child `ReportSection/ReportSection`, one per section.

## Stages

| source | state | kind |
| --- | --- | --- |
| "A requester asks for a technical report on a subject." | `TechnicalReport/TechnicalReport` | the process itself |
| "The requester gives the subject, the audience, and up to eight questions the report must answer." | `TechnicalReport/Brief` | a person's step |
| "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)." | `TechnicalReport/Outline` | agent work, checked, bounded |
| "The requester approves the outline or sends it back with comments" | `TechnicalReport/ApproveOutline` | a decision by a person, a wait |
| "the assistant revises it until it is approved" | `TechnicalReport/Outline` | agent work (loop from `ApproveOutline`) |
| "Every section is written at the same time, each by its own writer (an AI agent)." | `TechnicalReport/WriteSections`, child `ReportSection/ReportSection` | per-item work in parallel, a join |
| "A section is first drafted" | `ReportSection/DraftSection` | agent work (writer) |
| "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix, and the writer revises." | `ReportSection/ReviewSection` | agent work and a decision (reviewer) |
| "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it." | `ReportSection/ReviewSection`, `ReportSection/KeepSection` | a decision from data, then code |
| "When every section is accepted" | `TechnicalReport/WriteSections` | a wait on all children |
| "the sections are joined in outline order under the title" | `TechnicalReport/JoinSections`, `TechnicalReport/Assemble` | code joins the texts; the assistant places them under the title |
| "with an introduction and a conclusion written by the assistant" | `TechnicalReport/IntroduceAndConclude` | agent work, checked, bounded |
| "Remaining reviewer notes are listed in an appendix." | `TechnicalReport/JoinSections`, `TechnicalReport/Assemble` | code collects the notes; the assistant adds the appendix |
| "The requester approves the report or asks for changes to named sections" | `TechnicalReport/ApproveReport` | a decision by a person, a wait |
| "only those sections go through step 3 again before the report is assembled again" | `TechnicalReport/WriteSections` | per-item work: unnamed sections that have a text are skipped |

## Done when

| done when | checking state | on success |
| --- | --- | --- |
| subject and audience are not empty; one to eight questions | `TechnicalReport/Brief` | `briefed` |
| the outline has a title, one section per question, a heading and two or three bullets each | `TechnicalReport/Outline` | `outlined` |
| the decision is approve, send back with comments, or cancel | `TechnicalReport/ApproveOutline` | `approved`, `sendBack`, `cancelled` |
| the section is written under its heading (bullet coverage is judged by the reviewer) | `ReportSection/DraftSection` | `drafted` |
| the section is accepted, or what to fix is listed | `ReportSection/ReviewSection` | `accepted`, `sendBack`, `acceptedWithNotes` |
| the accepted text and remaining notes are in shared data | `ReportSection/KeepSection` | `sectionAccepted` |
| every section ended accepted | `TechnicalReport/WriteSections` | `sectionsAccepted` |
| the accepted texts are joined in outline order | `TechnicalReport/JoinSections` | `sectionsJoined` |
| the report holds the title, the joined sections and, when notes remain, the appendix | `TechnicalReport/Assemble` | `assembled` |
| the report also has an introduction and a conclusion | `TechnicalReport/IntroduceAndConclude` | `completed` |
| each change line names a section and says what to change | `TechnicalReport/ApproveReport` | `sendBack`, else `approved` or `cancelled` |

## Otherwise

| otherwise | route |
| --- | --- |
| the brief is blank or has more than eight questions | `incomplete` back to `Brief` |
| the requester declines the brief, outline or report form | `declined` end (the report is abandoned) |
| the outline fails its check | `revise` back to `Outline`; `checkFailed` when the rounds are used up |
| the outline is sent back without comments | `commentsMissing` back to `ApproveOutline` |
| the outline is sent back with comments | `sendBack` to `Outline` |
| a section text fails its check | `revise` back to `DraftSection`; `checkFailed` when the rounds are used up |
| the reviewer's answer fails its check | `revise` back to `ReviewSection`; `checkFailed` when the rounds are used up |
| the reviewer lists fixes, fewer than two rounds done | `sendBack` to `DraftSection` |
| the reviewer lists fixes after two rounds | `acceptedWithNotes` to `KeepSection` |
| a section ends without an accepted text | `childFailed` end of `TechnicalReport` |
| the assembled report fails its check | `revise` back to `Assemble`; `checkFailed` when the rounds are used up |
| the completed report fails its check | `revise` back to `IntroduceAndConclude`; `checkFailed` when the rounds are used up |
| a change line names no section of the outline | `changesUnclear` back to `ApproveReport` |
| the requester asks for changes | `sendBack` to `WriteSections` |
| an agent fails or runs out of time | `failed`, `timedOut` ends |

## Ends

| end | required on every route in |
| --- | --- |
| `approved` | "The report ends approved": the report was assembled and checked, and the requester's decision is approve |
| `cancelled` | "abandoned when the requester cancels at the outline or at the final approval": the requester's decision is cancel; no report was approved |
| `declined` | the model's `abandoned`, by a declined form; no report was approved |
| `sectionAccepted` | (`ReportSection`) a reviewed text, and either the reviewer accepted it or two rounds of fixes are done and the notes are kept beside it |
| `checkFailed` | (engine) an agent's work failed its check on the last allowed round |
| `failed` | (engine) an agent's state failed |
| `timedOut` | (engine) an agent's state ran out of time |
| `childFailed` | a section's child ended other than `sectionAccepted` |

The model's `abandoned` end appears in the chart as the two ends `cancelled` and `declined`.

## Loops

| loop | bound |
| --- | --- |
| `Brief` `incomplete` to `Brief` | unbounded: the requester may decline |
| `Outline` `revise` to `Outline` | 3 rounds, then `checkFailed` |
| `ApproveOutline` `commentsMissing` to `ApproveOutline` | unbounded: the requester may cancel or decline |
| `ApproveOutline` `sendBack` to `Outline` | unbounded, as the source says "until it is approved" |
| `DraftSection` `revise` to `DraftSection` | 3 rounds, then `checkFailed` |
| `ReviewSection` `revise` to `ReviewSection` | 3 rounds, then `checkFailed` |
| `ReviewSection` `sendBack` to `DraftSection` | `maxFixRounds` (2) rounds of fixes, then `acceptedWithNotes` |
| `Assemble` `revise` to `Assemble` | 3 rounds, then `checkFailed` |
| `IntroduceAndConclude` `revise` to `IntroduceAndConclude` | 3 rounds, then `checkFailed` |
| `ApproveReport` `changesUnclear` to `ApproveReport` | unbounded: the requester may cancel or decline |
| `ApproveReport` `sendBack` to `WriteSections` | unbounded: the source sets no limit |

## Outside resources

The source names no outside system, so there is none to fake. The agents (assistant, writer, reviewer) are replaced in the scripted runs by the stand-ins in `processes/TechnicalReport/scripted/` and `processes/ReportSection/scripted/`.

## Moved, left out, conflicts

- Moved: the joining of section texts and the collection of notes are code (`JoinSections`); the assistant only places them in the report (`Assemble`).
- Left out: nothing is out of scope.
- Conflicts: none found, so no order had to be chosen.

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `TechnicalReport`) | `Brief`, `ApproveOutline`, `ApproveReport` | `briefed`, `declined`, `approved`, `cancelled`, `sendBack` (`ApproveOutline`), `sendBack` (`ApproveReport`) |
| assistant | `Outline`, `Assemble`, `IntroduceAndConclude` | `outlined`, `assembled`, `completed` |
| writer | `DraftSection` | `drafted` |
| reviewer | `ReviewSection` | `accepted`, `sendBack` (`ReviewSection`) |
| (check, decision, clock) | `Brief`, `ApproveOutline`, `ApproveReport`, `ReviewSection` | `incomplete`, `commentsMissing`, `changesUnclear`, `acceptedWithNotes`, `revise`, `checkFailed`, `failed`, `timedOut` |
| (handler, join) | `WriteSections`, `JoinSections`, `KeepSection` | `sectionsAccepted`, `childFailed`, `sectionsJoined`, `sectionAccepted` |

## Goals

- `TechnicalReport`, "report.md is approved by the requester" (`approved`): `ApproveReport`, on the report built by `JoinSections`, `Assemble` and `IntroduceAndConclude` from the sections of `WriteSections`.
- `TechnicalReport`, "the report is abandoned, the requester having cancelled it" (`cancelled`): `ApproveOutline`, `ApproveReport`; by a declined form (`declined`): `Brief`, `ApproveOutline`, `ApproveReport`.
- `TechnicalReport`, work that could not be completed: `checkFailed` (`Outline`, `Assemble`, `IntroduceAndConclude`), `failed` and `timedOut` (an agent state), `childFailed` (`WriteSections`).
- `ReportSection`, "shared data holds the accepted text in sections/<id>.md" (`sectionAccepted`): `DraftSection` writes it, `ReviewSection` accepts it, `KeepSection` keeps it.
- `ReportSection`, "with the reviewer's remaining notes in sections/<id>.notes.md": `ReviewSection` lists them, `KeepSection` writes them.
