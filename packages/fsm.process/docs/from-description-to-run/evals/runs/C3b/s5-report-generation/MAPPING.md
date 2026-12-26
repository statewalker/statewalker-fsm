# MAPPING: Writing a technical report

Two processes: `TechnicalReport` (the requester's report, steps 1, 2, 4 and 5) and `ReportSection` (step 3 for one section). (qN) are the owner's answers, (GN) the readings, both in the analysis.

## Stages

| source | state | kind |
| --- | --- | --- |
| "A requester asks for a technical report on a subject." | the start of the run, carried by `TechnicalReport/Brief` | a person's step |
| "The requester gives the subject, the audience, and up to eight questions the report must answer." | `TechnicalReport/Brief` | a person's step, asked again until usable: a subject, an audience, one to eight questions (G2) |
| "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)." | `TechnicalReport/Outline` in `AgreeOutline` | agent work; the table checks the title, one section per question, the headings and the two or three bullets |
| "The requester approves the outline or sends it back with comments" | `TechnicalReport/ApproveOutline` in `AgreeOutline` | a person's choice with text; the comments are required on a send-back |
| "the assistant revises it until it is approved" | `sentBack` from `ApproveOutline` to `Outline`, with `comments` and the previous outline | loop through a person |
| "Every section is written at the same time, each by its own writer (an AI agent)." | `TechnicalReport/WriteSections`, one child `ReportSection` per section | per-item work, all at once, and the join |
| "A section is first drafted" | `ReportSection/DraftSection` | agent work |
| "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `ReportSection/ReviewSection` in `ReviewAndFix` | agent work, by another agent than the writer |
| "and the writer revises" | `ReportSection/ReviseSection` in `ReviewAndFix` | agent work |
| "After two rounds of fixes the section is accepted as it is" | `ReportSection/CheckRounds` in `ReviewAndFix` | a decision: `rounds` against the constant `fixRounds` (2); the second fix is reviewed too (q2) |
| "with the reviewer's remaining notes kept beside it" | `ReportSection/KeepSection` | code: shared `sections/<id>.md` and, beside it, `notes/<id>.md` with the last review's notes alone (q2) |
| "When every section is accepted" | `sectionsAccepted` of `WriteSections` | the join: every child of the pass ended `accepted` or `acceptedWithNotes` (G9) |
| "the sections are joined in outline order" | `TechnicalReport/JoinSections` in `Assemble` | code |
| "with an introduction and a conclusion written by the assistant" | `TechnicalReport/WriteIntroAndConclusion` in `Assemble` | agent work, done again at every assembly from the current sections (q3) |
| "under the title"; "Remaining reviewer notes are listed in an appendix." | `TechnicalReport/JoinReport` in `Assemble` | code; no appendix when no section has notes (G7) |
| "The requester approves the report or asks for changes to named sections" | `TechnicalReport/ApproveReport` | a person's choice with text: at least one line `<section id>: <what to change>`; the title, introduction and conclusion cannot be named (q3) |
| "only those sections go through step 3 again before the report is assembled again" | `changesAsked` from `ApproveReport` to `WriteSections` (its `skipIf` leaves the other sections alone), then `Assemble` | loop through a person; a new child, so a fresh allowance of rounds, starting from the current text and the request (G4) |
| "The report ends approved" | end `approved` | end |
| "or abandoned when the requester cancels at the outline or at the final approval." | end `abandoned` | end |
| (engine) serves "When every section is accepted": a section whose work failed ends the run `failed` (q4) | `TechnicalReport/SectionLost` | a pass-through from `childFailed` to `failed` |

No sentence is out of scope.

## Required contents

| item | carried by |
| --- | --- |
| "the subject, the audience" and the questions | `brief`, read by `Outline`, `WriteIntroAndConclusion`, and an input of `WriteSections`, so shown to every section's agents; `audience` is also a parameter of `ReportSection` |
| "a title" | `outline.title`, written by `JoinReport` |
| "a heading and two or three bullet points" | `outline.sections`, each item the parameter `section` of its `ReportSection`: read by `DraftSection`, `ReviewSection`, `ReviseSection` |
| "lists what to fix" | `fixes`, read by `ReviseSection` |
| "remaining reviewer notes" | `remaining`, then shared `notes/<id>.md`, read by `JoinReport` |
| the change asked for in a named section | `changes`, then the parameter `changeRequest`, with `currentText` |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| no question, more than eight, a blank subject or audience | `Brief` asked again (loop, unbounded: the requester may decline) |
| the requester declines the brief | `abandoned` (q1) |
| the outline sent back without comments | `ApproveOutline` asked again (loop, unbounded: the requester may cancel) |
| changes asked without a named section, for an unknown one, or without what to change | `ApproveReport` asked again (loop, unbounded: the requester may cancel) |
| the requester cancels, or declines the form, at the outline or the final approval | `abandoned`; what was written stays, nothing is approved |
| the outline sent back | `Outline`, `ApproveOutline` (loop, unbounded: "until it is approved") |
| changes to named sections | `WriteSections`, `Assemble`, `ApproveReport` (loop, unbounded: the requester ends it) |
| the reviewer lists fixes | `CheckRounds`, `ReviseSection`, `ReviewSection` (loop, two rounds of fixes: at most one draft, two revisions, three reviews) |
| (engine) an agent's output is malformed | `revise` back to the same agent; `failed` after the third call (loop, bounded) |
| (engine) an agent fails | `failed`; in a section, `childFailed` of `WriteSections`, then `SectionLost` and `failed` (q4) |
| waits | none has a time limit: the source gives none (G8) |
| outside resources | none |

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `TechnicalReport`) | `Brief`, `ApproveOutline`, `ApproveReport` | `briefed`, `sentBack`, `approved`, `changesAsked`, `abandoned` |
| assistant | `Outline`, `WriteIntroAndConclusion` | `outlined`, `written` |
| writer | `WriteSections`, `DraftSection`, `ReviseSection` | `drafted`, `revised` |
| reviewer | `WriteSections`, `ReviewSection` | `accepted` (`ReviewSection`), `fixesListed` |
| (check, decision) | `CheckRounds`, `KeepSection`, `SectionLost` | `roundsLeft`, `roundsSpent`, `accepted` (`KeepSection`), `acceptedWithNotes`, `revise`, `failed` (engine) |
| (handler, join) | `WriteSections`, `JoinSections`, `JoinReport` | `sectionsAccepted`, `joined`, `assembled` |

## Goals

- `TechnicalReport`'s outcome:
  - "report.md is approved by the requester" (`approved`): `ApproveReport`;
  - "holds the title, an introduction, every section in outline order, a conclusion and the remaining reviewer notes" (`approved`): `Assemble`, from the sections of `WriteSections`;
  - "the requester cancelled and nothing is approved" (`abandoned`): `Brief`, `ApproveOutline`, `ApproveReport`;
  - "an agent's work failed and no report is approved" (`failed`): `Outline`, `WriteIntroAndConclusion`, and `SectionLost` for a section.
- `AgreeOutline`'s outcome: "a title and one section per question, each with a heading and two or three bullet points": `Outline`; "approved by the requester", "the requester cancelled at the outline": `ApproveOutline`.
- `Assemble`'s outcome: "every section in outline order": `JoinSections`; "the introduction", "the conclusion": `WriteIntroAndConclusion`; "the title", "an appendix listing them": `JoinReport`.
- `ReportSection`'s outcome:
  - "accepted by the reviewer with no notes" (`accepted`): `ReviewSection`, kept by `KeepSection`;
  - "accepted as it is after the last round with the last review's notes" (`acceptedWithNotes`): `CheckRounds`, kept by `KeepSection`;
  - "an agent's work failed" (`failed`): `DraftSection`, `ReviewSection`, `ReviseSection`.
- `ReviewAndFix`'s outcome: "accepted by the reviewer and remaining is empty": `ReviewSection`; "the rounds of fixes are spent and remaining holds the last review's notes": `ReviseSection` (the fixes), `CheckRounds` (the bound and the notes).
- Actions the source assigns: "proposes an outline", "revises it": `Outline` by the assistant; "drafted", "the writer revises": `DraftSection`, `ReviseSection` by the writer; "checked by a reviewer": `ReviewSection` by the reviewer; "an introduction and a conclusion written by the assistant": `WriteIntroAndConclusion` by the assistant.
