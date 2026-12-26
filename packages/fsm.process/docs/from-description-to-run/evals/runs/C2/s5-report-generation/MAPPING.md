# MAPPING: Writing a technical report

Two processes: `TechnicalReport` (the run) and `ReportSection` (its child, one per section written). `(engine)` marks what the source does not name; `(q1)` to `(q4)` are the owner's answers.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The requester gives the subject, the audience, and up to eight questions the report must answer" | `TechnicalReport/GiveBrief` | a person's step, asked again until it has a subject, an audience and one to eight questions |
| "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)" | `TechnicalReport/ProposeOutline` | agent work, checked |
| "The requester approves the outline or sends it back with comments" | `TechnicalReport/ApproveOutline` | a person's choice with text |
| "the assistant revises it until it is approved" | `TechnicalReport/ProposeOutline`, on a later visit | agent work, from the previous outline and the comments |
| "Every section is written at the same time, each by its own writer (an AI agent)" | `TechnicalReport/WriteSections`, child `ReportSection` | per-item children, a join |
| "A section is first drafted" | `ReportSection/DraftSection` | agent work |
| "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `ReportSection/ReviewSection` | agent work, by an agent call of its own |
| "and the writer revises" | `ReportSection/ReviseSection` | agent work |
| "After two rounds of fixes the section is accepted as it is" | `ReportSection/CheckRounds` | a decision on `fixes` |
| "with the reviewer's remaining notes kept beside it" | `ReportSection/KeepSection` | code: shared `sections/<id>.md` and `notes/<id>.md` |
| "When every section is accepted" | `TechnicalReport/WriteSections` | the join: every child ended `accepted` or `acceptedWithNotes` |
| "the sections are joined in outline order under the title" | `Assemble/JoinSections`, `Assemble/ComposeReport` | code |
| "with an introduction and a conclusion written by the assistant" | `Assemble/WriteFrame` | agent work, at every assembly (q4) |
| "Remaining reviewer notes are listed in an appendix" | `Assemble/ComposeReport` | code; no appendix when there are no notes |
| "The requester approves the report or asks for changes to named sections" | `TechnicalReport/ApproveReport` | a person's choice with text |
| "only those sections go through step 3 again before the report is assembled again" | `TechnicalReport/WriteSections`, on a later visit | children for the named sections only; the others keep their text and notes |

`Assemble` is a composite: its three states share `body.md`, `introduction.md` and `conclusion.md`, and only `report.md` leaves it.

## Contents

| required | carried by |
| --- | --- |
| one section per question, a heading, two or three bullet points | asked by `ProposeOutline`'s prompt, checked by its table |
| the section's bullet points and the audience | parameters of `ReportSection`, read by `DraftSection`, `ReviewSection` and `ReviseSection` |
| the requester's comments | variable `comments`, read by `ProposeOutline` |
| the change asked of a named section | variable `changes`, then the child's parameters `change` and `currentText` |
| title, introduction, sections, conclusion, appendix | `ComposeReport`'s write of `report.md` |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| the brief has no subject, no audience, no question or more than eight | `GiveBrief` asks again (loop, unbounded: the requester may decline) |
| "sends it back with comments" | `ApproveOutline` `sentBack` to `ProposeOutline` (loop, unbounded: "until it is approved"); without comments the form is asked again |
| changes naming no section, a text that is not a section of the outline, or no change | `ApproveReport` asks again; the introduction and the conclusion cannot be named (q4) |
| "asks for changes to named sections" | `ApproveReport` `changesAsked` to `WriteSections` (loop, unbounded, driven by the requester) |
| "After two rounds of fixes" | `fixes` starts at 0 in each pass and rises with each `revised`; the section is reviewed once more after the second fix, and there is no third (q1): at most three reviews and two revisions a pass |
| the third review lists fixes / lists none | `roundsUsed` to `KeepSection`, end `acceptedWithNotes` / end `accepted` with no notes (q1) |
| "go through step 3 again" | a new child: its own two rounds, its notes replacing the earlier ones; the writer starts from the current text |
| (engine) an agent's output is malformed | `revise` back to the same state; `failed` on the third |
| (engine) an agent of `TechnicalReport` fails | end `failed` |
| (engine) a section's agent fails | the child ends `failed`; its parent routes no `childFailed`, so the engine commits it as `failed` (the table says the same of a child that ended without its section) and the report ends `failed`, never assembled with a section missing (q2) |
| "abandoned when the requester cancels at the outline or at the final approval" | `ApproveOutline`, `ApproveReport`: the choice `cancel` or a declined form, end `abandoned`, `status` naming where |
| (engine) the requester declines the brief | `GiveBrief`, end `abandoned` (q3) |
| "The report ends approved" | `ApproveReport` `approved` |
| cancel while agents work | none: the source allows a cancel only at the two approvals |
| the comments ask for more or fewer sections, against "one section per question" | one section per question holds (the specific rule); the prompt and the check say so |
| outside resources, deadlines | none in the source |

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run) | `GiveBrief`, `ApproveOutline`, `ApproveReport` | `briefGiven`, `approved`, `sentBack`, `changesAsked`, `abandoned` |
| assistant | `ProposeOutline`, `Assemble`, `WriteFrame` | `outlineProposed`, `framed`, `failed` (engine) |
| writer | `WriteSections`, `DraftSection`, `ReviseSection` | `drafted`, `revised`, `failed` (engine) |
| reviewer | `WriteSections`, `ReviewSection` | `accepted` (`ReviewSection`), `fixesListed` |
| (check, decision) | `ProposeOutline`, `WriteFrame`, `DraftSection`, `ReviewSection`, `ReviseSection`, `CheckRounds` | `revise`, `roundsUsed`, `roundsLeft` |
| (handler, join) | `WriteSections`, `JoinSections`, `ComposeReport`, `KeepSection` | `sectionsAccepted`, `joined`, `assembled`, `accepted` (`KeepSection`), `acceptedWithNotes` |

## Goals

- `TechnicalReport`'s outcome "the requester approved report.md" (`approved`): `ApproveReport`, on the report `Assemble` made; "the requester cancelled, status naming where" (`abandoned`): `GiveBrief`, `ApproveOutline`, `ApproveReport`; "an agent's work failed and no report was assembled with a section missing" (`failed`): `ProposeOutline`, `WriteSections`, `Assemble`.
- `Assemble`'s outcome: "the title", "the conclusion", "the introduction" in their places and "an appendix listing them": `ComposeReport`; the introduction's and the conclusion's text: `WriteFrame`; "every section unaltered in outline order": `JoinSections`.
- `ReportSection`'s outcome "its text is in shared sections/<id>.md and the reviewer's remaining notes in shared notes/<id>.md" (`accepted`, `acceptedWithNotes`): `KeepSection`, on the text of `DraftSection` and `ReviseSection` and the notes of `ReviewSection`; "at most two rounds of fixes": `CheckRounds`; "an agent's work failed" (`failed`): `DraftSection`, `ReviewSection`, `ReviseSection`.
- The source's actions: "proposes an outline": `ProposeOutline`, assistant; "approves the outline": `ApproveOutline`, requester; "drafted" and "revises": `DraftSection`, `ReviseSection`, writer; "checked": `ReviewSection`, reviewer; "an introduction and a conclusion": `WriteFrame`, assistant; "approves the report": `ApproveReport`, requester.
