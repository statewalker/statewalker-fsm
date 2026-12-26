# MAPPING

Two processes: `TechnicalReport` (the root) and `ReportSection` (one section, spawned per section).

## Stages

| source | state | kind |
| --- | --- | --- |
| "A requester asks for a technical report on a subject." / "The requester gives the subject, the audience, and up to eight questions the report must answer." | `TechnicalReport/Brief` | a person's step, re-asked until it has a subject, an audience and one to eight questions |
| (engine) step 2, "Outline.", as one phase: propose, send back, approve | `TechnicalReport/Outlining` | a composite: its two states share `comments` and `outline`, and it hands on `title`, `sections` and `toWrite` |
| "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)." | `TechnicalReport/Outlining/Outline` | agent work, checked, bounded |
| "the assistant revises it until it is approved" | `TechnicalReport/Outlining/Outline`, on `sentBack` | the same agent state, the requester's `comments` as input |
| "The requester approves the outline or sends it back with comments" | `TechnicalReport/Outlining/OutlineApproval` | a person's choice with text |
| "Every section is written at the same time, each by its own writer (an AI agent)." | `TechnicalReport/Sections`, child `ReportSection` | per-item children at once, a join |
| "A section is first drafted" | `ReportSection/Draft` | agent work, checked |
| "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `ReportSection/Review` | agent work (a review), checked |
| "and the writer revises" | `ReportSection/Fix` | agent work, checked |
| "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it." | `ReportSection/Review` (`acceptedAsIs`), `Publish` | the bound of the loop, code |
| (engine) the parent reads a child's result only from shared data: "kept beside it" | `ReportSection/Publish` | code: `sections/<id>.md` and `notes/<id>.md` |
| "When every section is accepted" | `TechnicalReport/Sections`, `written` | the join |
| "the sections are joined in outline order under the title" | `TechnicalReport/Assembly`: `Join`, `Compose` | code |
| "with an introduction and a conclusion written by the assistant" | `TechnicalReport/Assembly`: `Frame` | agent work, checked; after `Join`, since it reads the joined sections |
| "Remaining reviewer notes are listed in an appendix." | `TechnicalReport/Assembly`: `Compose` | code; the appendix is there when a note remains |
| "The requester approves the report or asks for changes to named sections" | `TechnicalReport/FinalApproval` | a person's choice with text: one line per change, `<section number>: <change>` |
| "only those sections go through step 3 again before the report is assembled again" | `FinalApproval` (`changesAsked`) sets `toWrite`; `Sections` spawns only those; `Assembly` runs again | loop |
| "The report ends approved, or abandoned when the requester cancels at the outline or at the final approval." | ends `approved`, `abandoned` | ends |

## Required contents

| item | carried by |
| --- | --- |
| subject, audience, questions | the form of `Brief`; variables `subject`, `audience`, `questions`; parameters of `ReportSection` |
| "a title and one section per question" | prompt `Outline.md`; the check of `Outline`: as many sections as questions |
| "a heading and two or three bullet points" | prompt `Outline.md`; the check of `Outline` |
| "against its bullet points and the audience" | prompt `Review.md`; its inputs `points`, `audience` |
| "under the title, with an introduction and a conclusion" | `Compose`'s write; the check of `Frame` |
| "Remaining reviewer notes" | `fixes` at `acceptedAsIs`, `notes/<id>.md`, the appendix of `report.md` |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| a blank subject or audience, no question, more than eight | `Brief` asks again (`reask`; unbounded: the requester may decline) |
| the requester declines the brief | the source's `abandoned` end, `status` `withdrawn` (the source names no cancel here) |
| the outline sent back | `sentBack` to `Outline` (loop, unbounded: "until it is approved"); without comments the form is asked again (`reask`) |
| the requester cancels, or declines the form, at the outline | `abandoned`, `status` `cancelledAtOutline` |
| the requester cancels, or declines the form, at the final approval | `abandoned`, `status` `cancelledAtFinalApproval` |
| changes asked with no section named, an unknown number or no text | `FinalApproval` asks again (`reask`) |
| the requester asks for changes | `changesAsked` to `Sections` (loop, unbounded: the source sets no limit); each section named gets a fresh `ReportSection`, so two rounds of fixes again |
| the reviewer lists what to fix | `fixesAsked` to `Fix`, `fixed` back to `Review` (loop, bounded: two rounds of fixes, three reviews) |
| the reviewer still lists something after the second round | `acceptedAsIs` to `Publish`, the list kept as notes |
| an agent's output breaks its check, or is missing a part (`Outline`, `Frame`, `Draft`, `Review`, `Fix`) | `revise` back to the same state; `checkFailed` on the third (loop, bounded) |
| an agent fails, or returns nothing at all | `failed`: the end of its process; in a child, `childFailed` of the root |
| a section's child ends without an accepted text | `Sections` `checkFailed`: the root's `checkFailed` end, the sections named in the reason |
| success | `approved` (root), `published` (`ReportSection`) |

"Approved" is two events: `outlineApproved` for the outline, `approved` for the report.

Nothing of the source is left out or out of scope. No two of its sentences decide one case differently. It names no outside resource.

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run) | `Brief`, `OutlineApproval`, `FinalApproval` | `briefed`, `abandoned`, `outlineApproved`, `sentBack`, `approved`, `changesAsked` |
| assistant | `Outline`, `Frame` | `proposed`, `framed` |
| writer | `Draft`, `Fix` (and `Sections`, which starts them) | `drafted`, `fixed` |
| reviewer | `Review` | `accepted`, `fixesAsked` |
| (check) | `Outline`, `Frame`, `Draft`, `Review`, `Fix`, `Brief`, `OutlineApproval`, `FinalApproval` | `acceptedAsIs`, `revise`, `reask`, `checkFailed` (`Outline`, `Frame`, `Draft`, `Review`, `Fix`) |
| (join) | `Sections` | `written`, `checkFailed` (`Sections`) |
| (handler) | `Join`, `Compose`, `Publish` | `joined`, `assembled`, `published` |

The engine sends `failed` and `childFailed`.

## Goals

- `TechnicalReport`'s outcome "report.md is the report the requester approved" (`approved`): `Assembly` writes it (`Join`, `Frame`, `Compose`), `FinalApproval` approves it; the subject, audience and questions come from `Brief`, the title and order from `Outline`, approved at `OutlineApproval`, the texts and notes from `Sections`.
- `Outlining`'s outcome "title and sections hold it": `Outline`; "toWrite lists every section of it", "status is cancelledAtOutline": `OutlineApproval`.
- "status names the step at which the requester gave up the report" (`abandoned`): `Brief`, `OutlineApproval`, `FinalApproval`.
- An agent's work never passed its check (`checkFailed`): `Outline`, `Assembly` (`Frame`), or `Sections` for a child; an agent failed (`failed`): `Outline`, `Assembly`; a section's child failed (`childFailed`): `Sections`. No report is approved at these three.
- `Assembly`'s outcome: "the title, every section in outline order": `Join`, `Compose`; "an introduction, a conclusion": `Frame`; "an appendix" of the remaining notes: `Compose`.
- `ReportSection`'s outcome "the section is accepted" (`published`): `Draft`, `Review`, `Fix`; "shared with the reviewer's remaining notes": `Publish`.
- Actions the source assigns: the assistant proposes and revises the outline (`Outline`) and writes the introduction and the conclusion (`Frame`); the writer drafts (`Draft`) and revises (`Fix`); the reviewer checks (`Review`); the requester approves, comments, cancels (`OutlineApproval`, `FinalApproval`).
