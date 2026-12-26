# MAPPING

The source ("Writing a technical report") is mapped to two processes: `TechnicalReport` (the root) and `Section`, its child, one per section. Quotes are the source's words. No row names a path: the layers (routes, cases) prove the routes and rules, and `processes/cases.json` holds the hand cases.

## Stages

| source | state | kind |
| --- | --- | --- |
| "A requester asks for a technical report on a subject." / "The requester gives the subject, the audience, and up to eight questions the report must answer." | `TechnicalReport/Brief` | a person's step, asked again until it holds a subject, an audience and 1 to `maxQuestions` (8) questions |
| "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)." | `TechnicalReport/Outline` | agent work, checked, bounded |
| "The requester approves the outline or sends it back with comments" | `TechnicalReport/ApproveOutline` | a person's choice with text |
| "the assistant revises it until it is approved" | `TechnicalReport/Outline` again, reading `comments` and the outline sent back | agent work (loop) |
| "Every section is written at the same time, each by its own writer (an AI agent)." | `TechnicalReport/WriteSections`, child `Section` | per-item children, a join |
| "A section is first drafted" / "the writer revises" | `Section/Write` | agent work, checked, bounded |
| "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `Section/Review` | agent work, a verdict |
| "with the reviewer's remaining notes kept beside it" | `Section/Publish` | a table's writes: `sections/<id>.md` and `notes/<id>.md` in the run's shared data |
| "When every section is accepted" | the join of `TechnicalReport/WriteSections` | a rule over the children |
| "Assemble." | `TechnicalReport/Assemble` | a composite: its three states share `body.md`, `introduction` and `conclusion` |
| "the sections are joined in outline order under the title" | `JoinSections` (the sections, `body.md`), `Compose` (under the title, `report.md`) | tables' writes |
| "with an introduction and a conclusion written by the assistant" | `Introduce` | agent work, checked, bounded |
| "Remaining reviewer notes are listed in an appendix." | `Compose` | a table's write; no appendix when no note remains |
| "The requester approves the report or asks for changes to named sections" | `TechnicalReport/FinalApproval` | a person's choice with text; a section is named by its number |
| "only those sections go through step 3 again before the report is assembled again" | `WriteSections` (`redo`, `changes`), then `Assemble` | per-item children for the named sections only |

## Required contents

| item | carried by |
| --- | --- |
| brief: subject, audience, "up to eight questions" | `Brief`'s form fields, each checked by its rule; `maxQuestions` (default 8) |
| outline: "a title" | `Outline`'s prompt step 2, its rule on `title` |
| outline: "one section per question" | `Outline`'s prompt step 3; its rule: as many sections as questions, every question copied in one of them, numbers 1, 2, 3… in order |
| outline: "a heading and two or three bullet points" | `Outline`'s prompt step 3; its rule on each section's `heading` and `points` |
| review: "against its bullet points and the audience" | `Review`'s prompt steps 2 and 3; its inputs `points` and `audience` |
| report: title, sections in outline order, introduction, conclusion, appendix | `Compose`'s write; `Introduce`'s prompt steps 2 and 3 for the two texts |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| a blank subject or audience, no question, or more than eight | `Brief` asks again (`reask`, unbounded: the requester may decline) |
| the requester declines the brief (the source names no such case) | `Brief` `abandoned` to the `abandoned` end (assumed, `RESULT.md`) |
| the outline breaks its shape | `Outline` `revise` back to `Outline`; `checkFailed` on the third (loop, bounded) |
| "or sends it back with comments" | `ApproveOutline` `outlineSentBack` to `Outline` (loop, unbounded: "until it is approved"; the requester may cancel) |
| sent back without comments | `ApproveOutline` asks again (`reask`) |
| the section's text is blank, repeats its heading, or is unchanged when a change was asked | `Write` `revise` back to `Write`; `checkFailed` on the third (loop, bounded) |
| "or lists what to fix, and the writer revises" | `Review` `fixesAsked` to `Write`, the list in `notes` (loop, bounded by the next row) |
| "After two rounds of fixes the section is accepted as it is" | `Review` `acceptedAsIs` to `Publish`: the third review still lists fixes (`fixRounds` is `maxFixRounds`, default 2); its list is the remaining notes |
| a verdict that is neither (accepted with fixes, or fixes asked with none listed) | `Review` `revise` back to `Review`; `checkFailed` on the third; it does not count as a round of fixes |
| the introduction or conclusion is blank or starts with a heading | `Introduce` `revise` back to `Introduce`; `checkFailed` on the third (loop, bounded) |
| "asks for changes to named sections" | `FinalApproval` `changesAsked` to `WriteSections` (loop, unbounded: the requester may approve or cancel) |
| changes asked without a section, with a number the outline does not have, or without saying what to change | `FinalApproval` asks again (`reask`) |
| end `approved`: "The report ends approved" | only from `FinalApproval`, after every section is accepted and `report.md` is assembled |
| end `abandoned`: "or abandoned when the requester cancels at the outline or at the final approval" | `ApproveOutline` and `FinalApproval` (the choice `cancel`, or the form declined), and `Brief` declined |
| ends `checkFailed`, `failed`, `childFailed` (engine): an agent's work is unusable three times, an agent fails, a section's agent fails | from `Outline`, `Assemble` (`Introduce`) and `WriteSections`; the source names no end for them |

The source's title and its step names are headings: they ask for nothing. Nothing else is left out. It names no outside resource, so there are no fakes; no two sentences decide one case differently.

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `TechnicalReport`) | `Brief`, `ApproveOutline`, `FinalApproval` | `briefed`, `outlineApproved`, `outlineSentBack`, `approved`, `changesAsked`, `abandoned` |
| assistant (an agent) | `Outline`, `Introduce` | `outlined`, `introduced` |
| writer (an agent per section) | `Write` | `written` |
| reviewer (an agent per section) | `Review` | `accepted`, `fixesAsked` |
| (check) | `Outline`, `Introduce`, `Write`, `Review`, `WriteSections` | `revise`, `checkFailed`, `acceptedAsIs` |
| (join) | `WriteSections` | `sectionsAccepted` |
| (handler) | `JoinSections`, `Compose`, `Publish` | `joined`, `assembled`, `published` |

`reask` is the engine's: a form whose answer no rule takes is asked again.

## Goals

- `TechnicalReport`'s outcome "report.md, approved by the requester" (`approved`): `Assemble` makes it, `FinalApproval` approves it; "answers every question of the brief in a section of its own" (`approved`): `Outline` (one section per question), `WriteSections` (each one written); "the requester cancelled it" (`abandoned`): `Brief`, `ApproveOutline`, `FinalApproval`; "an agent's work could not be used" (`checkFailed`, `failed`, `childFailed`): `Outline`, `WriteSections`, `Assemble`.
- `Assemble`'s outcome "the title, every section in outline order" and "an appendix": `JoinSections` (the sections), `Compose` (the title, the order of the parts, the appendix); "the introduction, the conclusion": `Introduce`.
- `Section`'s outcome "the section's accepted text": `Write` (the text), `Review` (accepted, or as it is after two rounds of fixes); "the reviewer's remaining notes": `Review` (`notes`); both files: `Publish` (`published`); "an agent's work could not be used" (`checkFailed`, `failed`): `Write`, `Review`.
- Actions the source assigns: "proposes an outline", "revises it": the assistant, `Outline`; "drafted", "revises": the writer, `Write`; "checked": the reviewer, `Review`; "an introduction and a conclusion": the assistant, `Introduce`; "approves": the requester, `ApproveOutline` and `FinalApproval`.
