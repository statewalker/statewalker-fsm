# MAPPING: writing a technical report

Source: `evals/scenarios/s5-report-generation/source.md`. Two processes: `TechnicalReport` (the whole report) and `ReportSection` (one section, spawned once per section).

## Stages

| source | state | kind |
| --- | --- | --- |
| "The requester gives the subject, the audience, and up to eight questions" | `TechnicalReport/Brief` | a person's form; the bound is the parameter `maxQuestions` (8); more questions, or none, are asked again (`reask`) |
| "The assistant proposes an outline: a title and one section per question" | `TechnicalReport/Outline` | agent work, its table checking the title, the count, the questions and the points; bounded (`rounds`, 3 calls) |
| "The requester approves the outline or sends it back with comments" | `TechnicalReport/ApproveOutline` | a person's choice with text; `sentBack` to `Outline` |
| "the assistant revises it until it is approved" | `Outline` ↔ `ApproveOutline` | a loop through a person, unbounded as the source says |
| "Every section is written at the same time, each by its own writer" | `TechnicalReport/Sections` | a parallel group: one `ReportSection` child per section |
| "A section is first drafted" / "the writer revises" | `ReportSection/Write` | agent work |
| "checked by a reviewer … accepts it or lists what to fix" | `ReportSection/Review` | agent work, a verdict with notes |
| "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it" | `ReportSection/Review` (`acceptedAsIs`), `ReportSection/Publish` | a bound (`maxFixRounds`, 2) counted in `fixRounds`; the notes go to notes/<number>.md |
| (engine) a child hands its result back through shared data; serves "with the … notes kept beside it" | `ReportSection/Publish` | a composed file |
| (engine) a broken agent must not cancel the other sections; serves the owner's answer `section-lost` | `ReportSection/GiveUp` | a pass-through leaf |
| "When every section is accepted, the sections are joined in outline order under the title, with an introduction and a conclusion written by the assistant" | composite `TechnicalReport/Assembly`: `Gather` (joins the sections for the assistant to read), `Frame` (introduction and conclusion, agent work), `Compose` (the report) | composed files and agent work |
| "Remaining reviewer notes are listed in an appendix" | `Compose` | a composed file; no appendix when no note remains |
| "The requester approves the report or asks for changes to named sections" | `TechnicalReport/FinalApproval` | a person's choice with text |
| "only those sections go through step 3 again before the report is assembled again" | `FinalApproval` → `Sections` | a loop through a person; `skipIf` leaves out the sections not named |

`Assembly` is a composite because `Gather`, `Frame` and `Compose` share body.md, introduction.md and conclusion.md, which nothing outside reads.

## Required contents

| item | carried by |
| --- | --- |
| subject, audience | variables, read by `Outline`, `Assembly` and, as spawn parameters, each `ReportSection` |
| a question per section | `questions` to `Outline`; `question` in each item of `outline`, a spawn parameter |
| "a heading and two or three bullet points" per section | `outline` items; `heading` and `points` as spawn parameters, read by `Write` and `Review` |
| the requester's comments on the outline | `comments` (every round's, one per line), read by `Outline`, both section agents and `Frame`: a comment such as a length binds the sections too |
| the fixes the reviewer lists | `notes`, kept as `fixes` for `Write` and for the next `Review` |
| the changes to named sections | `redo` (the numbers) and `changes` (the text), with the section as it stood (`previous`) |

## Done when, otherwise, ends, loops

| row | checked by, or route |
| --- | --- |
| the brief is complete | `Brief`'s rule: subject, audience, one to `maxQuestions` questions; else `reask` |
| "one section per question", "two or three bullet points" | `Outline`'s rule; else `revise`, and `checkFailed` after three calls |
| the outline is sent back without comments | `reask`: the source sends it back "with comments" |
| "against its bullet points and the audience" | `Review`'s prompt; no table can judge it |
| "When every section is accepted" | `Sections`' join: every child ended `published` |
| a section cannot be written (`failed` or `checkFailed` in `Write` or `Review`) | `GiveUp` → child end `unwritten`; the other sections finish, then `incomplete` with `missing` (owner's answer) |
| changes asked without a section, for an unknown one, or without saying what | `reask` |
| a writer, or the assistant in `Frame`, says it is done without having written its file | `revise`: the file is an optional output that the success rule requires, so the agent is sent back, three calls at most (the owner allows a limited retry) |
| `Outline` or `Frame` cannot work, or never passes its check | `failed`, `checkFailed` ends (engine) |
| a child crashes in the engine itself | `childFailed` end (engine) |
| "The report ends approved" | `approved`: report.md is the approved report |
| "abandoned when the requester cancels at the outline or at the final approval" | `abandoned`, `status` naming the step; the cancel choice and the declined form both mean it |
| the requester declines the brief | `abandoned` (owner's answer) |
| loops | `sentBack` (person, unbounded), `fixesAsked` (two rounds), `changesAsked` (person, unbounded), `revise` (three calls) |
| outside resources | none |

## Two sentences on one case

| sentences | order chosen |
| --- | --- |
| "the reviewer either accepts it or lists what to fix, and the writer revises" and "After two rounds of fixes the section is accepted as it is" | the second is more specific: a reviewer still listing fixes after two rounds sends nothing back (`acceptedAsIs`); cases in `ReportSection/Review` |
| "When every section is accepted, the sections are joined" and "only those sections go through step 3 again before the report is assembled again" | the sections not named stay accepted and are joined again as they were |

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `TechnicalReport`) | `Brief`, `ApproveOutline`, `FinalApproval` | `briefed`, `abandoned`, `outlineApproved`, `sentBack`, `approved`, `changesAsked` |
| assistant | `Outline`, `Frame` | |
| writer | `Write` | |
| reviewer | `Review` | `accepted`, `fixesAsked` |
| (check) | `Outline`, `Frame`, `Write`, `Review` | `outlined`, `framed`, `drafted`, `acceptedAsIs`, `revise`, `checkFailed` |
| (handler) | `Gather`, `Compose`, `Publish` | `gathered`, `assembled`, `published` |
| (decision) | `GiveUp` | `unwritten` |
| (join) | `Sections` | `written`, `incomplete` |

## Goals

- `TechnicalReport`, "report.md is the report the requester approved, with one section per question" (`approved`): `Brief` (the questions), `Outline` (a section per question), `Sections` (the text), `Assembly` (report.md), `FinalApproval` (the approval).
- `TechnicalReport`, "when the requester cancelled, status says at which step" (`abandoned`): `Brief`, `ApproveOutline`, `FinalApproval`.
- `TechnicalReport`, "when a section could not be written, missing names it" (`incomplete`): `Sections`.
- `TechnicalReport`, engine ends with no report: `checkFailed` (an outline, introduction or conclusion that never passed its check), `failed` (their agent broke down), `childFailed` (a section's process crashed): `Outline`, `Frame`, `Sections`.
- `Assembly`, "the title, an introduction, every section in outline order, a conclusion": `Gather` (the order), `Frame` (introduction, conclusion), `Compose` (the whole).
- `Assembly`, "when reviewer notes remain, an appendix listing them": `Compose`.
- `ReportSection`, "its accepted text … and the reviewer's remaining notes": `Write` (the text), `Review` (the acceptance, the notes), `Publish` (both files).
- `ReportSection`, "otherwise the section is reported unwritten": `GiveUp`.
- Action "writes the introduction and the conclusion": `Frame`, assistant. Action "lists what to fix": `Review`, reviewer. Action "revises": `Write`, writer; `Outline`, assistant.
