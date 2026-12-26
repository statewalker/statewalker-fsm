# MAPPING: writing a technical report

Two processes: `Report` (the root) and `Section` (one per section, spawned by `Report/Sections`).

## Stages

| source | state | kind |
| --- | --- | --- |
| "A requester asks for a technical report on a subject"; "The requester gives the subject, the audience, and up to eight questions the report must answer" | `Report/Brief` | a person's step, asked again until it holds one to eight questions (`maxQuestions`) |
| "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)" | `Report/Outline` | agent work, checked, bounded |
| "The requester approves the outline or sends it back with comments" | `Report/ApproveOutline` | a person's choice with text |
| "Every section is written at the same time, each by its own writer (an AI agent)" | `Report/Sections`, child `Section` | per-item children, a join |
| "A section is first drafted", "the writer revises" | `Section/Write` | agent work, checked, bounded |
| "checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `Section/Review` | agent work (a judgement), its fix rounds bounded |
| "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it" | `Section/Review` (`acceptedAsIs`, `maxFixRounds`), `Section/Publish` (`notes/<id>.md` beside `sections/<id>.md`) | a bound sent by the check, code |
| (engine) a child gives its parent only how it ended; serves "the sections are joined" | `Section/Publish` | code: the result to shared data |
| "When every section is accepted" | `Report/Sections` (`sectionsAccepted`) | the join |
| "the sections are joined in outline order under the title" | `Report/Assembly`: `Join` (the order), `Assemble` (the title) | code |
| "with an introduction and a conclusion written by the assistant" | `Report/Assembly`: `Frame` | agent work, checked, bounded |
| "Remaining reviewer notes are listed in an appendix" | `Report/Assembly`: `Assemble` | code |
| "The requester approves the report or asks for changes to named sections" | `Report/ApproveReport` | a person's choice with text |
| "only those sections go through step 3 again" | `Report/Sections`: its later visit spawns only the ids in `redo` | per-item children |
| "before the report is assembled again" | `Report/Assembly`, entered again: `Join`, `Frame`, `Assemble` | code, agent work |

## Required contents

| item | carried by |
| --- | --- |
| subject, audience | `Brief` sets them; inputs of `Outline` and `Frame`, parameters of `Section`; `Write`'s prompt carries both, `Review`'s the audience |
| the questions | `Brief` sets `questions`; `Outline`'s rule asks for one section per question, its question copied; each reaches its writer as `question` |
| title | `Outline` returns it; `Assemble` writes it as the first line |
| heading, two or three bullet points | `Outline`'s rule counts them; parameters `heading`, `points` of `Section`; both prompts carry them |
| the requester's outline comments | `ApproveOutline` sets `comments`, an input of `Outline` |
| the reviewer's list of what to fix | `Review` returns `notes`, an input of `Write` and the send-back's reason |
| the requester's changes | `ApproveReport` sets `redo` and `changes`; `changes` and the text as it was (`previous`) are parameters of the named sections' children |
| introduction, conclusion | `Frame` returns them, `Assemble` writes them under their headings |
| remaining notes | `Publish` writes `notes/<id>.md`, `Assemble` lists them per section |

## Done when, otherwise, loops

| row | checked by, route |
| --- | --- |
| "up to eight questions" | `Brief`'s rule; none, or more: `reask` back to `Brief` (loop, unbounded: the requester may decline) |
| "one section per question", "two or three bullet points" | `Outline`'s rule; else `revise`, `checkFailed` after the third failed check |
| "revises it until it is approved" | `outlineSentBack` to `Outline` (loop through the requester, unbounded, as the source says) |
| sent back without comments | `reask` back to `ApproveOutline`: the source says "with comments" |
| "lists what to fix, and the writer revises" | `fixRequested` to `Write` (loop, bounded: two rounds) |
| a revision that changes nothing | `Write`'s rule: `revise`, `checkFailed` after the third failed check |
| "After two rounds of fixes" | `fixRounds` has reached `maxFixRounds`: `acceptedAsIs` to `Publish`, where `accepted` goes |
| an invalid verdict (accepted with notes, a fix without one) | `Review`: `revise`, counted apart from the rounds of fixes, `checkFailed` after the third |
| changes asked for a section not in the outline, or without saying what | `reask` back to `ApproveReport` |
| "asks for changes to named sections" | `changesRequested` to `Sections` (loop through the requester, unbounded) |
| "abandoned when the requester cancels at the outline or at the final approval" | declining the form of `ApproveOutline` or `ApproveReport`: `abandoned` |
| (engine) the requester declines the brief | `abandoned`, the source's only non-success end (assumed) |
| (engine) an agent's output keeps failing its check | `checkFailed`; in a child, its own `checkFailed` end, which the join passes on |
| (engine) an agent fails | `failed`; in a child, `childFailed` in `Report` |

## Two sentences, one case

| sentences | order chosen |
| --- | --- |
| "the reviewer either accepts it or lists what to fix, and the writer revises" / "After two rounds of fixes the section is accepted as it is" | the second is the more specific: the third review still lists what remains, and those notes are kept instead of sent back |
| "Every section is written at the same time" / "only those sections go through step 3 again" | the second wins on a later visit: only the named sections are spawned |

## Left out

Nothing: every sentence of the source has a row.

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run) | `Brief`, `ApproveOutline`, `ApproveReport` | `briefed`, `abandoned`, `outlineApproved`, `outlineSentBack`, `approved`, `changesRequested` |
| assistant | `Outline`, `Frame`, `Join`, `Assemble` | `proposed`, `framed` |
| writer | `Sections`, `Write`, `Publish` (assumed) | `written` |
| reviewer | `Sections`, `Review` | `accepted`, `fixRequested` |
| (check) | `Outline`, `Frame`, `Write`, `Review` | `revise`, `checkFailed` (`Outline`, `Frame`, `Write`, `Review`), `acceptedAsIs` |
| (handler) | `Join`, `Assemble`, `Publish` | `joined`, `assembled`, `published` |
| (join) | `Sections` | `sectionsAccepted`, `checkFailed` (`Sections`) |

## Goals

- `Report`, "report.md answers every question of the brief in the approved outline's order" (`approved`): `Brief` (the questions), `Outline` (a section per question), `ApproveOutline` (the approval), `Sections` (each section's text), `Assembly` (the file), `ApproveReport` (the end).
- `Report`, "the requester cancelled" (`abandoned`): `Brief`, `ApproveOutline`, `ApproveReport`.
- `Report`, no usable output from an agent (`checkFailed`): `Outline`, `Frame`, `Sections` (a section's agent); an agent that failed (`failed`): `Outline`, `Frame`; a section's agent that failed (`childFailed`): `Sections`.
- `Assembly`, "every section in outline order": `Join`; "an introduction and a conclusion": `Frame`; "the title" and "the remaining reviewer notes in an appendix": `Assemble`.
- `Section`, "the accepted section": `Write` (the text), `Review` (the acceptance), `Publish` (the shared file); "the reviewer's remaining notes": `Review` (the list), `Publish` (the shared file).
- Actions: "The requester gives" the brief: `Brief`, requester; "The assistant proposes", "revises" the outline: `Outline`, assistant; a section "drafted", "the writer revises": `Write`, writer; "checked by a reviewer": `Review`, reviewer; "an introduction and a conclusion written by the assistant": `Frame`, assistant; "approves the report or asks for changes": `ApproveReport`, requester.
