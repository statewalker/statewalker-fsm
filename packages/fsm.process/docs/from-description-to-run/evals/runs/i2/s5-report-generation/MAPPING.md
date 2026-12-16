# MAPPING — Writing a technical report

Source: `evals/scenarios/s5-report-generation/source.md`. Two processes: `Report` (root) and
`Section` (one child per section and round, spawned by `Report/Sections`).

## Stages

| # | Source (quoted) | Process / state | Kind |
| --- | --- | --- | --- |
| 1 | "The requester gives the subject, the audience, and up to eight questions the report must answer." | `Report/Brief` (form `brief`) | a person's step |
| 2 | "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points …)" | `Report/Outline/Propose` | agent work |
| 3 | "The requester approves the outline or sends it back with comments" / "cancels at the outline" | `Report/Outline/ReviewOutline` (form `outlineDecision`) | a person's step + decision (approve / revise / cancel) |
| 4 | "the assistant revises it until it is approved" | transition `ReviewOutline --revise--> Propose` | loop (unbounded) |
| — | "approves the outline" → the stages of one goal | `Report/Outline` | composite (engine grouping) |
| 5 | "Every section is written at the same time, each by its own writer" | `Report/Sections` (spawns `Section` per section; join on `job:*`) | per-item work, parallel |
| 6 | "A section is first drafted" / "the writer revises" | `Section/Draft` | agent work (writer) |
| 7 | "then checked by a reviewer (another AI agent) against its bullet points and the audience" | `Section/Review` | agent work (reviewer) |
| 8 | "the reviewer either accepts it or lists what to fix" | `Section/Review` events `accept` / `fix` | decision (agent's verdict) |
| 9 | "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it." | `Section/Review` event `limit` (fixes = 2) | bounded loop |
| 10 | (engine) a section's result must reach the parent: "A child gives its parent only how it ended" | `Section/Publish` writes `sections/<slot>.md`, `notes/<slot>.md` to the run's shared data | code (engine) |
| 11 | "When every section is accepted" | `Report/Sections` trigger: join over this round's spawn keys | join (engine) |
| 12 | "the sections are joined in outline order under the title" + "Remaining reviewer notes are listed in an appendix" (gather part) | `Report/Assemble/Collect` (reads shared data → `body.md`, `appendix.md`) | code |
| 13 | "with an introduction and a conclusion written by the assistant" | `Report/Assemble/Frame` | agent work |
| 14 | "the sections are joined … under the title … Remaining reviewer notes are listed in an appendix" | `Report/Assemble/Compose` (→ `report.md`) | code |
| — | "Assemble" as one goal | `Report/Assemble` | composite (engine grouping) |
| 15 | "The requester approves the report or asks for changes to named sections" / "cancels … at the final approval" | `Report/FinalApproval` (form `finalDecision`) | a person's step + decision |
| 16 | "only those sections go through step 3 again before the report is assembled again" | transition `FinalApproval --changesRequested--> Sections`, `toWrite` = named slots only | loop (unbounded) |

## Ends

| End (root event) | Source | How |
| --- | --- | --- |
| `approved` | "The report ends approved" | `FinalApproval` decision `approve` |
| `abandoned` | "abandoned when the requester cancels at the outline" | `ReviewOutline` decision `cancel`, or the form declined |
| `abandoned` | "… or at the final approval" | `FinalApproval` decision `cancel`, or the form declined |
| `failed` (engine) | not in the source | `Propose` or `Frame` agent failed; routed to an end (common sense: nothing to show) |
| `childFailed` (engine) | not in the source | a `Section` child failed (its writer or reviewer agent failed); `Sections` routes it to an end |
| `sectionFailed` (engine) | not in the source | the join saw a child that did not end `published` |

## Loops

| Loop | Bound | Test paths |
| --- | --- | --- |
| Outline sent back with comments → Propose | none ("until it is approved") | `outline-revised`, `outline-revised-unchanged` (same comment twice) |
| Section review `fix` → Draft | two rounds of fixes, then `limit` | `approved-mixed-reviews` (accept / fixOnce / never in one run) |
| Final approval `changes` → Sections (named only) → Assemble | none | `final-changes`, `final-changes-unchanged` (same change twice) |

## Outside resources

None. The source names no repository, tracker or delivery channel. The report itself is the
output file `report.md` of the root instance (shown to the requester at the final approval).

## Decisions where the source is silent or ambiguous

- **Up to eight questions**: a form field `questions`, one question per line (arrays are not allowed
  in a schema). More than eight lines: only the first eight are kept (`Brief` trigger).
- **Cancel**: offered only where the source names it (outline and final approval), as a `cancel`
  decision and also as a declined form. The brief has no cancel.
- **"asks for changes to named sections"**: the requester names sections by number or heading,
  comma-separated, with one comment for all of them. Names that match no section are ignored; if
  none match, every section is rewritten (stated in the form's field description).
- **A rewritten section** is a new `Section` child with the requester's comment and its previous
  text as parameters; it again gets up to two rounds of reviewer fixes.
- **Notes in the appendix**: only notes left by a section accepted at the limit; a section
  rewritten later replaces its notes (empty if accepted cleanly).
- **Agent failure**: not in the source; the run ends (`failed` / `childFailed`).
- Test knobs (parameters of `Report`, passed to each `Section`): `reviewModes` (per section,
  comma-separated: `accept`, `fixOnce`, `never`, `fail`) steers the scripted reviewer / writer;
  `failAt` (`Propose` or `Frame`) makes that scripted agent fail. Both default to empty (accept, no failure).

## Goals (step 3)

### `Report` — outcome: "The report is approved, or abandoned at the outline or the final approval."
- "approved" ← `FinalApproval` (`approved`); "abandoned" ← `Outline/ReviewOutline` or `FinalApproval` (`abandoned`).
- `Brief` serves: the subject, audience and questions are known (input of everything after).
- `Outline` serves: an approved outline exists (input of `Sections`).
- `Sections` serves: every section to write this round is accepted and in the shared data.
- `Assemble` serves: `report.md` exists for this round (input of `FinalApproval`).
- `FinalApproval` serves: the end, or the list of sections to rewrite.

### `Report/Outline` — outcome: "An outline (a title, one section per question with 2–3 bullets) is approved, or the requester cancelled."
- "an outline exists" ← `Propose` (`outline`, `outline.md`).
- "approved / cancelled" ← `ReviewOutline` (`outlineApproved` / `abandoned`).
- Each child: `Propose` serves "an outline exists"; `ReviewOutline` serves "approved or cancelled".

### `Report/Assemble` — outcome: "report.md holds the title, introduction, sections in outline order, conclusion and an appendix of remaining notes."
- "sections in outline order" + "appendix of notes" (gathered) ← `Collect` (`body.md`, `appendix.md`).
- "introduction" + "conclusion" ← `Frame` (`intro.md`, `conclusion.md`).
- "report.md holds all of it under the title" ← `Compose` (`report.md`).

### `Section` (child process) — outcome: "The section's text is accepted (cleanly or at the limit) and published to the shared data with its remaining notes."
- "a text exists" ← `Draft`; "accepted / fix list / limit" ← `Review`; "published" ← `Publish`.
