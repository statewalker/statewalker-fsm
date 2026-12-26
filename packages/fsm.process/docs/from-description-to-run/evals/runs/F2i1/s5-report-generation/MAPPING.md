# MAPPING

Source: `evals/scenarios/s5-report-generation/source.md`, "Writing a technical report".

## Stages

| source | state | kind |
| --- | --- | --- |
| "The requester gives the subject, the audience, and up to eight questions the report must answer" | `Report/Brief` | a person's step, re-asked until usable (`maxQuestions`, default 8) |
| "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)" | `Report/Outline`, `Propose` | agent work, checked, bounded; the outline's schema and check carry every item to its writer |
| "The requester approves the outline or sends it back with comments; the assistant revises it until it is approved" | `Outline/ApproveOutline` | a person's choice with text; `comments` is `Propose`'s input |
| "Every section is written at the same time, each by its own writer (an AI agent)" | `Report/Sections`, child `Section` | per-item children, a join |
| "A section is first drafted" / "the writer revises" | `Section/WriteSection`, `Draft` | agent work, checked, bounded |
| "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `WriteSection/Review` | agent work, bounded; the audience reaches it as an input of the spawning state |
| "After two rounds of fixes the section is accepted as it is" | `WriteSection/Rounds` | a decision on a count (`fixRounds`, default 2) |
| "with the reviewer's remaining notes kept beside it" | `WriteSection/Publish` | data: `sections/<number>.md`, `notes/<number>.md` |
| "the sections are joined in outline order under the title" | `Report/Assemble`, `JoinSections` | data: `body.md` |
| "with an introduction and a conclusion written by the assistant" | `Assemble/Introduce` | agent work, checked, bounded |
| "Remaining reviewer notes are listed in an appendix" | `Assemble/Compose` | data: `report.md`, `## Appendix` only when a note remains |
| "The requester approves the report or asks for changes to named sections" | `Report/FinalApproval` | a person's choice with text; sections named by number |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| a blank brief, no question, more than `maxQuestions` | `reask`, the brief asked again (loop, unbounded) |
| the requester declines the brief | `notBriefed` back to `Brief`, no end: the owner says a brief not submitted leaves nothing to abandon |
| "sends it back with comments" | `sentBack` to `Propose` (loop, unbounded: the requester may cancel); without comments `reask`; path `accepted-as-is`, its `route` |
| "lists what to fix, and the writer revises" | `fix` to `Rounds`, `fixAgain` to `Draft` (loop, bounded) |
| "After two rounds of fixes the section is accepted as it is" | `acceptedAsIs` to `Publish` after the review following the second fix, its notes kept; path `accepted-as-is`, its `visits`, `files` |
| "only those sections go through step 3 again before the report is assembled again" | `changesAsked` to `Sections`, which spawns only the numbers in `redo`, then `Assemble` again (loop, unbounded); path `redo-section`, its `children`, `visits` |
| a number not in the outline, no change said | `reask` of the final form; path `redo-section`, its `route` |
| "The report ends approved" | `approved` end |
| "abandoned when the requester cancels at the outline or at the final approval" | declining either form: `abandoned` end |
| (engine) an output failing its check | `revise` to the same agent state, `checkFailed` on the third |
| (engine) an agent or a section that fails | `failed`, `childFailed`, `checkFailed` ends |

Outside resources: none.

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run) | `Brief`, `Outline`, `ApproveOutline`, `FinalApproval` | `briefed`, `notBriefed`, `outlined`, `sentBack`, `abandoned`, `approved`, `changesAsked` |
| assistant | `Outline`, `Propose`, `Assemble`, `Introduce` | `proposed`, `introduced` |
| writer | `Sections`, `WriteSection`, `Draft` | `drafted` |
| reviewer | `Sections`, `WriteSection`, `Review` | `passed`, `fix` |
| (check, decision) | `Propose`, `Draft`, `Review`, `Introduce`, `Rounds` | `revise`, `checkFailed` (`Propose`, `Draft`, `Review`, `Introduce`), `fixAgain`, `acceptedAsIs` |
| (handler, join) | `JoinSections`, `Compose`, `Publish`, `Sections` | `joined`, `assembled`, `accepted`, `written`, `checkFailed` (`Sections`) |

## Goals

- `Report`'s outcome "report.md is approved by the requester" (`approved`): `Brief` (the questions), `Outline` (title and sections), `Sections` (each section's text and notes), `Assemble` (the file), `FinalApproval` (the approval); "the requester abandoned the report" (`abandoned`): `Outline`, `FinalApproval`; "an agent's work failed" (`checkFailed`, `failed`, `childFailed`): `Outline`, `Sections`, `Assemble`.
- `Outline`'s outcome "a title and one section per question" : `Propose`; "approved by the requester": `ApproveOutline`.
- `Assemble`'s outcome "the title … every section in outline order": `JoinSections`, `Compose`; "an introduction, a conclusion": `Introduce`; "an appendix listing them": `Compose`.
- `WriteSection`'s outcome "sections/<number>.md and notes/<number>.md": `Draft` (the text), `Review` (the notes), `Rounds` (the bound), `Publish` (the files).
