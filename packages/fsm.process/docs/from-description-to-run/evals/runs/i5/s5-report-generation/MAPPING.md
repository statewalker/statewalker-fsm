# MAPPING — "Writing a technical report" → `Report` + `Section`

Library: `processes/Report` (root) and `processes/Section` (one child per section, spawned by `Report/WriteSections`).

## Stages

| # | Source (quoted) | State | Kind |
|---|---|---|---|
| 1 | "The requester gives the subject, the audience, and up to eight questions" | `Report/Brief` (form `brief`; output `brief` = { subject, audience, questions[] }) | person's step; asked until given (1–8 questions) |
| 2 | "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points)" | `Report/Outlining/Propose` (agent; `outline.md`, variable `outline` = { title, sections[{ heading, bullets[] }] }) | agent work |
| 3 | "The requester approves the outline or sends it back with comments; the assistant revises it until it is approved" | `Report/Outlining/OutlineReview` (form `outline`, kind `approval`) → `sentBack` back to `Propose` with the comment as reason | person's decision; loop (unbounded, person-driven) |
| 4 | "Every section is written at the same time, each by its own writer" | `Report/WriteSections` (spawns one `Section` per outline section; join on `job:*`) | per-item work (fan-out / fan-in) |
| 5 | "A section is first drafted" (by its writer, an AI agent) | `Section/Write` (agent; `section.md`, `draftedRound`) | agent work |
| 6 | "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `Section/Review` (agent; `verdict`, `notes`, `reviewedRound`) | agent work + decision (`accept` / `fix` / `limit`) |
| 7 | "and the writer revises" | `Section/Write` again (reason = reviewer's list) | loop |
| 8 | "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it" | `Section/Review` trigger: third `fix` verdict → `limit`; `keptNotes` = the notes | loop bound |
| 9 | (engine) the child gives its parent only how it ended — serves "kept beside it" and "the sections are joined" | `Section/Publish` (code: `shared/sections/<n>.md`, `shared/notes/<n>.md`) | code (engine) |
| 10 | "When every section is accepted" | join in `Report/WriteSections` trigger (all of this round's jobs `done`) | wait (engine join) |
| 11 | "the sections are joined in outline order under the title" ; "Remaining reviewer notes are listed in an appendix" | `Report/Assembly/Collect` (code: `body.md`, `appendix.md`) | code |
| 12 | "with an introduction and a conclusion written by the assistant" | `Report/Assembly/Frame` (agent: `introduction.md`, `conclusion.md`) | agent work |
| 13 | (engine) the whole report as one file — serves "joined … under the title, with an introduction and a conclusion … appendix" | `Report/Assembly/Compose` (code: `report.md`) | code (engine) |
| 14 | "The requester approves the report or asks for changes to named sections" | `Report/FinalReview` (form `final`: decision approve/changes, sections, comments); unusable section list → asked again | person's decision; asked until given |
| 15 | "only those sections go through step 3 again before the report is assembled again" | `FinalReview` → `changes` → `WriteSections` (spawns only the named sections, round r2…, with the comments and the previous text) → `Assembly` → `FinalReview` | loop (person-driven) |
| 16 | "The report ends approved" | `FinalReview` → `approved` → end | end |
| 17 | "or abandoned when the requester cancels at the outline or at the final approval" | declined form `outline` / `final` → `abandoned` → end | end |

### Required contents (one row per item, carried to the step that writes it)

| Item | Carried by | Written by |
|---|---|---|
| title | `outline.title` | `Compose` (first line of `report.md`) |
| one section per question (heading, 2–3 bullets) | `outline.sections[]` → `Section` params `heading`, `bullets`, `question` | `Section/Write` |
| sections in outline order | `shared/sections/<n>.md`, n = outline position | `Collect` (`body.md`) |
| introduction | `introduction.md` | `Frame` |
| conclusion | `conclusion.md` | `Frame` |
| remaining reviewer notes | `Section` `keptNotes` → `shared/notes/<n>.md` | `Collect` (`appendix.md`) → `Compose` (`## Appendix: reviewer notes`) |

## Ends

- `approved` — the requester approves the final report.
- `abandoned` — the requester declines the outline review form, or the final review form (source). Also the brief form (not in the source: a requester who never gives the brief; see RESULT.md).
- `failed` — the outline or framing agent cannot do the work (engine; common sense: no report can be produced).
- `childFailed` — a section writer or reviewer fails (engine; common sense: the report cannot be completed).

## Loops

- Brief asked until 1–8 questions are given (`Brief` → `unusable` → `Brief`).
- Outline sent back with comments until approved (`OutlineReview` → `sentBack` → `Propose`), person-driven, unbounded.
- Section fix loop (`Review` → `fix` → `Write`), bounded: at most two rounds of fixes, then `limit` → accepted as is.
- Final changes (`FinalReview` → `changes` → `WriteSections`), person-driven, unbounded.
- Final review asked until the named sections are valid (`FinalReview` → `unusable` → `FinalReview`).

## Outside resources

None. The requester and the agents are the only actors; the report stays in the run's files (`report.md`). No fixtures.

## Out of scope

- "A requester asks for a technical report on a subject." — the trigger to start the process (the run's start).

## Goals

`Report` outcome: "report.md holds the approved report: the title, an introduction, one section per outline section in outline order, a conclusion and an appendix of remaining reviewer notes; or the report is abandoned."
- the brief (subject, audience, questions) is known → `Brief`
- the title and one section per question are agreed → `Outlining` (`Propose`, `OutlineReview`)
- every section is written and accepted → `WriteSections` (children `Section`)
- the sections joined in order with the appendix → `Assembly/Collect`
- introduction and conclusion → `Assembly/Frame`
- report.md as one document → `Assembly/Compose`
- approved or abandoned → `FinalReview` (and the declines on `Brief`, `OutlineReview`)

`Outlining` outcome: "The outline (title, one section per question) is approved, or the requester cancelled."
- an outline exists → `Propose`; approved or cancelled → `OutlineReview`.

`Assembly` outcome: "report.md holds the title, introduction, sections in outline order, conclusion and appendix."
- sections + appendix → `Collect`; introduction + conclusion → `Frame`; one file → `Compose`.

`Section` outcome: "shared/sections/<n>.md holds the accepted section and shared/notes/<n>.md the reviewer's remaining notes (empty when accepted clean)."
- a draft → `Write`; accepted, or accepted as is after two rounds → `Review`; published to the run's shared data → `Publish`.
