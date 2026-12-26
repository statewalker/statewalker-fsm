# MAPPING

## Stages

| source | state | kind |
| --- | --- | --- |
| "A requester asks for a technical report on a subject." | `TechnicalReport/TechnicalReport` | the whole process |
| (engine) groups "Brief" and "Outline" | `TechnicalReport/Planning` | composite |
| "The requester gives the subject, the audience, and up to eight questions the report must answer." | `TechnicalReport/GiveBrief` | a person's step: `briefed`; declining gives `abandoned` |
| (engine) groups "The assistant proposes an outline" with "The requester approves the outline or sends it back" | `TechnicalReport/AgreeOutline` | composite |
| "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)." | `TechnicalReport/ProposeOutline` | agent work, checked: `proposed`, `revise`, `checkFailed` |
| "The requester approves the outline or sends it back with comments" | `TechnicalReport/ApproveOutline` | a person's step: `outlineApproved`, `sendBack`, `abandoned` |
| (engine) groups "Every section is written at the same time" | `TechnicalReport/Writing` | composite |
| "Every section is written at the same time, each by its own writer (an AI agent)." / "When every section is accepted" | `TechnicalReport/WriteSections` | per-item work, a parallel group and its join: `sectionsAccepted`, `childFailed` |
| (engine) one child process per section, "each by its own writer" | `SectionWriting/SectionWriting` | child process |
| "A section is first drafted" / "and the writer revises" | `SectionWriting/DraftSection` | agent work, checked: `drafted`, `revise`, `checkFailed` |
| (engine) groups "checked by a reviewer" with "accepts it or lists what to fix" | `SectionWriting/SectionReview` | composite |
| "then checked by a reviewer (another AI agent) against its bullet points and the audience" | `SectionWriting/ReviewSection` | agent work, checked: `reviewed`, `revise`, `checkFailed` |
| "the reviewer either accepts it or lists what to fix" / "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it." | `SectionWriting/JudgeSection` | a decision (code): `sectionAccepted`, `sentBack` |
| (engine) groups "Assemble" and "Final approval" | `TechnicalReport/Finishing` | composite |
| (engine) groups "with an introduction and a conclusion written by the assistant" with the joining | `TechnicalReport/FinishingAssembly` | composite |
| "with an introduction and a conclusion written by the assistant" | `TechnicalReport/AssembleReport` | agent work, checked: `framed`, `revise`, `checkFailed` |
| "the sections are joined in outline order under the title" / "Remaining reviewer notes are listed in an appendix." | `TechnicalReport/FinishingCompose` | code: `assembled` |
| "The requester approves the report or asks for changes to named sections" | `TechnicalReport/ApproveReport` | a person's step: `approved`, `changesAsked`, `abandoned` |

## Moved, checked and left out

| source | where and why |
| --- | --- |
| "up to eight questions" | the condition of `briefed` in `GiveBrief` (parameter `maxQuestions`, 8); at least one question is required (expert answer) |
| "a title and one section per question" | the check on `proposed` in `ProposeOutline` |
| "the sections are joined in outline order under the title" | moved from the assistant to code (`FinishingCompose`): the assistant writes only the introduction and conclusion in `AssembleReport` |
| "with the reviewer's remaining notes kept beside it" | written by `JudgeSection` to `sections/<id>.notes.md` |
| "only those sections go through step 3 again before the report is assembled again" | `changesAsked` returns to `WriteSections`, which skips the unnamed sections, then `AssembleReport` and `FinishingCompose` run again |
| "A requester asks for a technical report on a subject." | the request starts the run; the subject is given in `GiveBrief` |

## Done when

| done when | checking state |
| --- | --- |
| the brief is complete | `GiveBrief` (`briefed`) |
| the outline has a title, one section per question, a heading and two or three bullets each | `ProposeOutline` (`proposed`) |
| the requester decided on the outline | `ApproveOutline` |
| the section has a body and no heading line of its own | `DraftSection` (`drafted`) |
| the verdict is accept, or fix with a list | `ReviewSection` (`reviewed`) |
| "When every section is accepted" | `WriteSections` (`sectionsAccepted`) |
| introduction and conclusion are written | `AssembleReport` (`framed`) |
| the report file is composed | `FinishingCompose` (`assembled`) |
| the requester decided on the report | `ApproveReport` |

## Otherwise

| otherwise | route |
| --- | --- |
| the outline is badly formed | `ProposeOutline` `revise`; the third time `checkFailed` |
| "sends it back with comments" | `ApproveOutline` `sendBack` to `ProposeOutline` |
| "lists what to fix" | `JudgeSection` `sentBack` to `DraftSection` |
| the section or verdict is badly formed | `DraftSection` or `ReviewSection` `revise`; the third time `checkFailed` |
| the framing text is badly formed | `AssembleReport` `revise`; the third time `checkFailed` |
| a section's child does not end accepted | `WriteSections` `childFailed` |
| "asks for changes to named sections" | `ApproveReport` `changesAsked` to `WriteSections` |
| an agent's work fails or runs out of time | `failed` or `timedOut` in `ProposeOutline`, `DraftSection`, `ReviewSection`, `AssembleReport` |

## Ends

| end | what the source requires on every route in |
| --- | --- |
| `approved` | "The report ends approved": only from `ApproveReport` `approved`, the requester's verdict is approve |
| `abandoned` | "abandoned when the requester cancels at the outline or at the final approval": from `ApproveOutline` and `ApproveReport`; also from `GiveBrief` when the requester declines the brief, which the source does not mention |
| `sectionAccepted` | the section is written, and either accepted by the reviewer or two rounds of fixes are done with the remaining notes kept |
| `checkFailed` | (engine) a checked agent result was badly formed a third time |
| `failed` | (engine) an agent's work failed |
| `timedOut` | (engine) an agent's work ran out of time |
| `childFailed` | (engine) a section's child process did not end `sectionAccepted` |

## Loops

| loop | bound |
| --- | --- |
| `ApproveOutline` to `ProposeOutline` (`sendBack`) | none: "the assistant revises it until it is approved" |
| `JudgeSection` to `DraftSection` (`sentBack`) | two rounds of fixes (`maxFixRounds`), so at most three drafts of a section |
| `ApproveReport` to `WriteSections` (`changesAsked`) | none: the requester decides |
| `ProposeOutline` to itself (`revise`) | three attempts, then `checkFailed` |
| `AssembleReport` to itself (`revise`) | three attempts per assembly, then `checkFailed` |
| `DraftSection` and `ReviewSection` to themselves (`revise`) | the third failed check gives `checkFailed` |

## Outside resources and conflicts

| resource or conflict | fake, or order chosen |
| --- | --- |
| no outside system | none to fake; the agents are stood in for by each process's scripted stand-ins |
| conflicts in the source | none found |

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `TechnicalReport`) | `GiveBrief`, `ApproveOutline`, `ApproveReport` | `briefed`, `abandoned`, `outlineApproved`, `sendBack`, `changesAsked`, `approved` |
| assistant | `ProposeOutline`, `AssembleReport` | |
| writer | `DraftSection` | |
| reviewer | `ReviewSection` | |
| (check, decision, clock) | `ProposeOutline`, `DraftSection`, `ReviewSection`, `JudgeSection`, `AssembleReport`, `FinishingCompose` | `proposed`, `revise`, `checkFailed`, `drafted`, `reviewed`, `framed`, `assembled`, `sectionAccepted`, `sentBack`, `timedOut` |
| (handler, join) | `ProposeOutline`, `DraftSection`, `ReviewSection`, `AssembleReport`, `WriteSections` | `failed`, `sectionsAccepted`, `childFailed` |

## Goals

- `TechnicalReport`, "the requester approved the assembled report": `ApproveReport`, end `approved`.
- `TechnicalReport`, "or cancelled it": `GiveBrief`, `ApproveOutline`, `ApproveReport`, end `abandoned`.
- `TechnicalReport`, neither fact holds on the engine ends: `checkFailed` (`ProposeOutline`, `AssembleReport`), `failed` and `timedOut` (`ProposeOutline`, `AssembleReport`), `childFailed` (`WriteSections`).
- `Planning`, "the requester approved an outline with a title and one section per question": `AgreeOutline`, after `GiveBrief`.
- `AgreeOutline`, the same fact: `ProposeOutline` (the form) and `ApproveOutline` (the approval).
- `Writing`, "every section has an accepted text": `WriteSections`.
- `Writing`, "the reviewer's remaining notes kept beside it": `JudgeSection` in each child.
- `Finishing`, "the assembled report has the requester's verdict": `FinishingAssembly` then `ApproveReport`.
- `FinishingAssembly`, "report.md holds the assembled report": `AssembleReport` (introduction and conclusion) and `FinishingCompose` (the file).
- `SectionWriting`, "the section's accepted text is in the run's shared data": `JudgeSection` (`sectionAccepted`); otherwise `checkFailed`, `failed`, `timedOut`.
- `SectionWriting`, "with the reviewer's remaining notes beside it": `JudgeSection`.
- `SectionReview`, "published as accepted, else sent back with the list of fixes": `ReviewSection` (the verdict and list) and `JudgeSection`.
