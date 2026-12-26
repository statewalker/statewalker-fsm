# MAPPING

Source: `scenarios/s5-report-generation/source.md`, "Writing a technical report".

## Stages

| source | state | kind |
| --- | --- | --- |
| "A requester asks for a technical report on a subject." | the start of `TechnicalReport` | the run's start (no start parameter: the brief gives the subject) |
| "The requester gives the subject, the audience, and up to eight questions the report must answer." | `TechnicalReport/Brief` | a person's step, asked again until it holds one to eight questions |
| "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)"; "the assistant revises it until it is approved" | `Outline/ProposeOutline` | agent work, checked, bounded |
| "The requester approves the outline or sends it back with comments" | `Outline/ApproveOutline` | a person's choice with text |
| "Every section is written at the same time, each by its own writer (an AI agent)" | `Sections`, child `ReportSection` (`Write`) | per-item children, a join |
| "A section is first drafted"; "and the writer revises" | `Write/Draft` | agent work, checked, bounded |
| "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `Write/Review` | agent work, checked, bounded |
| "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it" | `Write/Rounds` | a decision from data (the number of fix requests) |
| (engine) the accepted text and its notes reach the parent; "kept beside it" | `Write/Publish` | code (a table's `write` to the shared data) |
| "When every section is accepted, the sections are joined in outline order" | `Assemble/JoinSections` | code (a `write`) |
| "with an introduction and a conclusion written by the assistant" | `Assemble/Introduce` | agent work, checked, bounded |
| "under the title"; "Remaining reviewer notes are listed in an appendix." | `Assemble/Compose` | code (a `write`) |
| "The requester approves the report or asks for changes to named sections" | `FinalApproval` | a person's choice with text |
| "only those sections go through step 3 again before the report is assembled again" | `Sections` (`skipIf`), then `Assemble` | the same children, for the named sections only |

## Required contents

| item | carried by | checked by |
| --- | --- | --- |
| "up to eight questions" | `Brief`'s form (one per line) | `Brief`'s rule: one to eight non-blank lines |
| "a title and one section per question" | `ProposeOutline`'s prompt | its rule: a title, as many sections as questions |
| "a heading and two or three bullet points" | `ProposeOutline`'s prompt | its rule: a heading, 2 or 3 points per section |
| "against its bullet points and the audience" | `Review`'s prompt, parameters `points`, `audience` | the reviewer's judgement (no table can check it) |
| "lists what to fix" | `Review`'s output `notes` | its rule: `fix` needs a note |
| "in outline order", "under the title", "an introduction and a conclusion", "an appendix" | `JoinSections`, `Introduce`, `Compose` | `Introduce`'s rule (both texts there); the rest is composed by code |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| no question, more than eight, or a blank subject or audience | `Brief` asked again, `reask` (loop, unbounded: the requester may decline) |
| the requester declines the brief | `abandoned` (the source's non-success end; the source names only the outline and the final approval) |
| the outline breaks its shape | `revise` back to `ProposeOutline`; `checkFailed` on the third (loop, bounded) |
| "sends it back with comments" | `sentBack` to `ProposeOutline`, the comments in `outlineComment` (loop, unbounded: "until it is approved"); no comment: asked again |
| "the requester cancels at the outline" | decline of `ApproveOutline`: `abandoned` |
| a draft is blank, or repeats the section's heading | `revise` back to `Draft`; `checkFailed` on the third (loop, bounded) |
| "lists what to fix, and the writer revises" | `fix` to `Rounds`, `again` to `Draft` (loop: "two rounds of fixes") |
| "After two rounds of fixes the section is accepted as it is" | the third review still lists fixes: `Rounds` `acceptedAsIs` to `Publish`, the notes kept in `remaining` |
| a verdict `fix` without a note | `revise` back to `Review`, not counted as a round of fixes; `checkFailed` on the third (loop, bounded) |
| no usable introduction or conclusion | `revise` back to `Introduce`; `checkFailed` on the third (loop, bounded) |
| "asks for changes to named sections" | `changesAsked` to `Sections` (loop, unbounded); no known section or no text: asked again |
| "the requester cancels … at the final approval" | decline of `FinalApproval`: `abandoned` |
| an agent fails | `failed` end; in a section `failed` of the child, `childFailed` of `TechnicalReport` |
| a section ends without a usable text | `checkFailed` of the child, joined as `checkFailed` of `TechnicalReport` |
| success | `approved` (`TechnicalReport`), `written` (`ReportSection`) |

Outside resources: none.

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `TechnicalReport`) | `Brief`, `Outline`, `ApproveOutline`, `FinalApproval` | `briefed`, `outlineApproved`, `sentBack`, `changesAsked`, `approved`, `abandoned` |
| assistant | `ProposeOutline`, `Assemble`, `Introduce` | `proposed`, `introduced` |
| writer | `Write`, `Draft` | `drafted` |
| reviewer | `Review` | `accepted`, `fix` |
| (check) | `ProposeOutline`, `Draft`, `Review`, `Introduce` | `revise`, `checkFailed` (`ProposeOutline`, `Draft`, `Review`, `Introduce`) |
| (decision) | `Rounds` | `again`, `acceptedAsIs` |
| (handler) | `JoinSections`, `Compose`, `Publish` | `joined`, `assembled`, `written` (`Publish`) |
| (join) | `Sections` | `written` (`Sections`), `checkFailed` (`Sections`), `childFailed` |

## Goals

- `TechnicalReport`'s outcome "approved with report.md answering the brief's questions" (`approved`): `Brief` (the questions), `Outline` (one section per question), `Sections` and `ReportSection` (each section's text), `Assemble` (the file), `FinalApproval` (the requester's approval); "abandoned by the requester" (`abandoned`): `Brief`, `Outline` (`ApproveOutline`), `FinalApproval`; an agent failed (`failed`): `Outline`, `Assemble`; a section's agent failed (`childFailed`): `Sections`; no usable output after three tries (`checkFailed`): `Outline`, `Sections`, `Assemble`.
- `Outline`'s outcome "a title and one section per question": `ProposeOutline`; "the requester approved it": `ApproveOutline`.
- `Write`'s outcome "accepted text": `Draft`, `Review`, `Rounds`; "in the run's shared data", "remaining notes": `Publish`, from `Review` and `Rounds`.
- `Assemble`'s outcome "every section in outline order": `JoinSections`; "an introduction, a conclusion": `Introduce`; "the title, an appendix": `Compose`.
