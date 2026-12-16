# MAPPING — Writing a technical report

Source: `evals/scenarios/s5-report-generation/source.md`. Library: `processes/Report` (root) and `processes/Section` (one child per section).

## Stages

| # | Source (quoted) | Process / state | Kind |
| --- | --- | --- | --- |
| 1 | "The requester gives the subject, the audience, and up to eight questions the report must answer." | Report / `Brief` | person's step (form `brief`; questions one per line) |
| 1a | "up to eight questions" | Report / `Brief` → `unusable` → `Brief` | loop: asked until given (0 or more than 8 questions) |
| 2 | "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points …)" | Report / `Outline/Propose` | agent work (writes `outline.md`, returns `outline`) |
| 2a | "The requester approves the outline or sends it back with comments" | Report / `Outline/Approve` | person's step (form `outline`: decision approve / sendBack + comments) |
| 2b | "the assistant revises it until it is approved" | `Outline/Approve` → `sendBack` → `Outline/Propose` | loop (unbounded, a person drives it) |
| 2c | "(engine)" serves "approves the outline" | `Outline/Approved` | pass-through leaf: one exit event `outlined` |
| 3 | "Every section is written at the same time, each by its own writer" | Report / `Sections` | per-item work: spawns one `Section` per section to (re)write; join on `job:*` |
| 3a | "A section is first drafted" | Section / `Draft` | agent work (writer; `draft.md`) |
| 3b | "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | Section / `Review` | agent work (reviewer; `verdict`, `notes`) + decision from data in its trigger |
| 3c | "and the writer revises" | Section / `Review` → `fix` → `Draft` | loop (agent loop) |
| 3d | "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it." | Section / `Review` → `limit` → `Publish` | loop bound: third review that still asks for fixes ends the loop; notes kept |
| 3e | "(engine)" serves "the sections are joined" (results must reach the parent) | Section / `Publish` | code: copies `draft.md` and notes to the run's shared data `sections/<slot>.md`, `notes/<slot>.md` |
| 4 | "When every section is accepted, the sections are joined in outline order under the title" | Report / `Assemble/Collect` | code: builds `body.md` and `appendix.md` from shared data |
| 4a | "with an introduction and a conclusion written by the assistant" | Report / `Assemble/Frame` | agent work (`intro.md`, `conclusion.md`) |
| 4b | "Remaining reviewer notes are listed in an appendix." | `Assemble/Collect` (appendix.md) + `Assemble/Join` | code: `report.md` = title + intro + body + conclusion + appendix |
| 5 | "The requester approves the report" | Report / `Final` | person's step (form `final`: decision approve / changes + sections + comments) |
| 5a | "or asks for changes to named sections; only those sections go through step 3 again before the report is assembled again" | `Final` → `changes` → `Sections` (only the named slots) → `Assemble` → `Final` | loop (unbounded, a person drives it) |
| 5b | (engine) a change request naming no known section | `Final` → `unusable` → `Final` | loop: asked until given |
| 6 | "The report ends approved" | `Final` → `approve` → end `approved` | end |
| 7 | "or abandoned when the requester cancels at the outline or at the final approval" | `Outline/Approve` declined, `Final` declined → end `abandoned` | end |

## Ends

- `approved` — the requester approves the final report (`Final` approve).
- `abandoned` — the requester declines the outline form, or the final form (source). Also the brief form (decision: not in the source, see RESULT.md).
- `failed` — the outline or the intro/conclusion agent cannot do its work (engine; common sense: nothing to show the requester).
- `childFailed` — a section's writer or reviewer fails (engine; common sense: the report cannot be assembled without the section).

## Loops

1. Brief asked until 1–8 questions are given (`Brief` → `unusable` → `Brief`).
2. Outline sent back with comments until approved (`Approve` → `sendBack` → `Propose`); unbounded (a person drives it).
3. Section draft/review: `Review` → `fix` → `Draft`, at most two rounds of fixes, then `limit` (accepted as it is, notes kept).
4. Final changes: `Final` → `changes` → `Sections` (named only) → `Assemble` → `Final`; unbounded.
5. Final change request naming no section of the outline: `Final` → `unusable` → `Final`.

## Outside resources

None. The source names no repository, tracker or delivery channel. The report is delivered as the file `report.md` of the run (an output of `Assemble/Join`), shown to the requester in the final form.

## Goals

Report outcome: "The report is approved and report.md holds it, or the requester abandoned it."
- The subject, audience and 1–8 questions are known → `Brief`.
- An outline (title, one section per question, 2–3 bullets each) is approved → `Outline` (`Propose`, `Approve`, `Approved`).
- Every section is written and accepted (or accepted as is after two rounds, with notes) → `Sections` + `Section` children.
- report.md joins the sections in outline order under the title, with an introduction, a conclusion and an appendix of remaining notes → `Assemble` (`Collect`, `Frame`, `Join`).
- The requester approved, or asked for changes to named sections that are rewritten → `Final`.

Outline outcome: "The requester approved an outline with a title and one section per question."
- An outline is proposed (or revised from comments) → `Propose`.
- The requester's decision is known → `Approve`.
- One exit for the approved outline → `Approved`.

Assemble outcome: "report.md holds the title, introduction, sections in outline order, conclusion and appendix."
- Sections in outline order + appendix of notes → `Collect`.
- Introduction and conclusion → `Frame`.
- report.md → `Join`.

Section outcome: "The section text and any remaining reviewer notes are in the run's shared data."
- A draft that covers the bullets for the audience → `Draft`.
- A verdict: accepted, fix (at most twice), or accepted as is → `Review`.
- The text and notes reach the parent → `Publish`.
