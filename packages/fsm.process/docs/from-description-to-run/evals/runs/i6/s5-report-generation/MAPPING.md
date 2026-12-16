# MAPPING: Writing a technical report → `Report` (root) + `Section` (child, one per section)

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 1 | "The requester gives the subject, the audience, and up to eight questions the report must answer." | `Report/Brief` (form `brief`) | person's step |
| 1a | "up to eight questions" | `Report/Brief` → `unusable` → `Brief` (more than eight, or none) | loop: asked until given |
| 2 | "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)." | `Report/Planning/Outline` | agent work (outputs `outline`, `outline.md`) |
| 2a | "The requester approves the outline or sends it back with comments" | `Report/Planning/ApproveOutline` (form `outline`: approve / revise / cancel) | person's decision |
| 2b | "the assistant revises it until it is approved" | `ApproveOutline` → `revise` → `Outline` (comments as reason) | loop (person-driven, unbounded) |
| 3 | "Every section is written at the same time, each by its own writer (an AI agent)." | `Report/Sections` spawns one `Section` per section; join on `job:*` | per-item work (fan-out / fan-in) |
| 3a | "A section is first drafted" | `Section/Write` (visit 1) | agent work (writer) |
| 3b | "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `Section/Review` (events `accept`, `fix`, `limit`; outputs `verdict`, `notes`) | agent work (reviewer) + decision in its trigger |
| 3c | "and the writer revises" | `Review` → `fix` → `Write` (notes as reason) | loop (agent, bounded) |
| 3d | "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it." | `Review` → `limit` → `Publish` (the trigger counts `fixes`; at 2 a third `fix` verdict becomes `limit`) | bound of 3c |
| 3e | "the reviewer's remaining notes kept beside it" | `Section/Publish`: `shared/notes/<slot>.md` beside `shared/sections/<slot>.md` | code |
| 3f | (engine) a child gives its parent only how it ended | `Section/Publish` writes the section to the run's shared data | code (engine) |
| 4 | "When every section is accepted" | `Report/Sections` join (all this round's jobs done with `published`) | join (engine) |
| 4a | "the sections are joined in outline order" | `Report/Assembly/Collect` (reads `shared/sections/*` in outline order → `body.md`; `shared/notes/*` → `appendix.md`) | code |
| 4b | "with an introduction and a conclusion written by the assistant" | `Report/Assembly/Frame` (→ `intro.md`, `conclusion.md`) | agent work |
| 4c | "under the title ... Remaining reviewer notes are listed in an appendix." | `Report/Assembly/Join` (→ `report.md`: title, introduction, sections, conclusion, appendix) | code |
| 5 | "The requester approves the report or asks for changes to named sections" | `Report/FinalApproval` (form `final`: approve / changes + sections + comments / cancel) | person's decision |
| 5a | "only those sections go through step 3 again before the report is assembled again" | `FinalApproval` → `changes` → `Sections` (spawns only the named sections, with the comments and the previous text) → `Assembly` | loop (person-driven, unbounded) |
| 5b | (engine) "named sections" must name sections of the outline | `FinalApproval` → `unusable` → `FinalApproval` (no section named, or a name not in the outline) | loop: asked until given |

### Required contents (one row per item)

| Item | Carried by | Written by |
| --- | --- | --- |
| outline: title | `outline.title` (variable), `outline.md` | `Outline` |
| outline: one section per question, heading + 2–3 bullets | `outline.sections[]` | `Outline` (trigger checks the count = number of questions, 2–3 bullets each) |
| section text | `section.md` (child) → `shared/sections/<slot>.md` | `Section/Write`, `Section/Publish` |
| reviewer's remaining notes | `notes` (child var) → `shared/notes/<slot>.md` | `Section/Review`, `Section/Publish` |
| report: title | `report.md` first line `# <title>` | `Join` |
| report: introduction, conclusion | `intro.md`, `conclusion.md` | `Frame` |
| report: sections in outline order | `body.md` | `Collect` |
| report: appendix of remaining notes | `appendix.md` | `Collect` (lists), `Join` (places) |

## Ends

| End | Where |
| --- | --- |
| `approved` | `FinalApproval` approve |
| `abandoned` | `ApproveOutline` cancel or declined form; `FinalApproval` cancel or declined form; `Brief` declined form (the source names no end for it: a requester who withdraws the brief abandons the report, the end that fits) |
| `failed` | an agent that fails (`Outline`, `Frame`): engine end, no source end |
| `timedOut` | an agent state in a loop that times out (`Outline`, `Frame`) – routed where `failed` goes (the root's end) |
| `childFailed` | a `Section` child that failed (writer or reviewer failed or timed out) |
| `failed` (Sections) | a child that ended without `published` (defensive) |

## Loops

1. `Brief` ↔ `Brief` (`unusable`: none or more than eight questions).
2. `Planning/ApproveOutline` → `Outline` (`revise`), unbounded, the requester drives it.
3. `Section/Review` → `Write` (`fix`), bounded: at most two rounds of fixes, then `limit`.
4. `FinalApproval` → `Sections` → `Assembly` → `FinalApproval` (`changes`), unbounded, the requester drives it.
5. `FinalApproval` ↔ `FinalApproval` (`unusable`: no section, or an unknown section named).

## People

| Person | Asking states |
| --- | --- |
| requester | `Brief`, `ApproveOutline`, `FinalApproval` |
| assistant | an agent: `Outline`, `Frame` |
| writer (one per section) | an agent: `Section/Write` |
| reviewer (one per section) | an agent: `Section/Review` |

## Outside resources

None. The source names no repository, tracker or file outside the run: the brief comes from the requester's form, the report is the output file `report.md`.

## Out of scope

- What happens to the approved report after the process ends (publishing, sending): not in the source.

## Decisions on ambiguities

- "After two rounds of fixes the section is accepted as it is": the reviewer reviews after each revision; after the second revision, a third review that still lists fixes ends the loop (`limit`) and its notes are the "remaining notes". So a section sees at most 3 reviews and 3 writes.
- "asks for changes to named sections": sections are named by their number or (part of) their heading, comma-separated; the comments go to every redone section's writer as `changes`, with the previous text.
- A redone section goes through the full step 3 again (draft, review, up to two fix rounds), its fix counter starting from 0.
- The introduction and conclusion are written again on each assembly (the sections changed).

## Goals

Root `Report` ("report.md is approved by the requester, or the report is abandoned"):
- a brief to work from → `Brief`
- report.md exists → `Assembly`
- approved, or abandoned at the final approval → `FinalApproval`
- abandoned at the outline → `Planning`
- the sections the report is made of → `Sections`

`Planning` ("The requester approved an outline with a title and one section per question, or abandoned the report"):
- an outline with a title and one section per question → `Outline`
- approved or abandoned → `ApproveOutline`

`Assembly` ("report.md holds the title, the introduction, every section in outline order, the conclusion and an appendix of remaining notes"):
- every section in outline order; the appendix's notes → `Collect`
- the introduction; the conclusion → `Frame`
- the title, and everything in report.md → `Join`

`Section` (child; "published to shared/sections/<slot>.md, accepted or after two rounds of fixes, with the remaining notes"):
- the section's text → `Write`
- accepted, or two rounds of fixes reached; the remaining notes → `Review`
- in the shared data → `Publish`
