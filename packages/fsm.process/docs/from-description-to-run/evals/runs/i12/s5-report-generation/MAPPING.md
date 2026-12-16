# MAPPING — "Writing a technical report" → `Report` (root) + `Section` (child per section)

Source: `evals/scenarios/s5-report-generation/source.md`.

## Stages

| # | Source words (quoted) | State | Kind | Notes |
|---|---|---|---|---|
| 0 | "A requester asks for a technical report on a subject." | `Report` (root) | process | The requester is the person of every form (role `requester`). |
| 1 | "The requester gives the subject, the audience, and up to eight questions the report must answer." | `Brief` | person's step (form `brief`) | questions: one per line (a schema takes no arrays: chart.md). |
| 1a | "up to eight questions" | `Brief` → `unusable` → `Brief` | loop (asked until given) | Trigger splits lines; 0 or more than 8 → asked again with `briefNote`. |
| 2 | "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)." | `DraftOutline` | agent work | Checklist: title; one section per question, same order; heading; 2–3 bullets. Variable `outline`. |
| 2a | (engine) checks of "a title and one section per question … two or three bullet points" | `DraftOutline` trigger: `recheck` → `DraftOutline`, 3rd failed check `checkFailed` → root end | loop with no person (bounded: 3 checks) | `outlineTries` reset to 0 by every step entering `DraftOutline` (`Brief`, `ApproveOutline`). |
| 2b | "The requester approves the outline or sends it back with comments" | `ApproveOutline` | person's step (form `outlineReview`: `decision` approve/sendBack + `comments`) | Handler writes `outline.md` and shows it. |
| 2c | "sends it back with comments; the assistant revises it until it is approved" | `ApproveOutline` → `sendBack` → `DraftOutline` | loop a person drives (unbounded) | `feedback` variable + reason; previous outline as input `plan`. |
| 2d | "with comments" (sendBack without comments) | `ApproveOutline` → `unclear` → `ApproveOutline` | loop (asked until given) | `outlineNote` shown on the re-asked form. |
| 3 | "Every section is written at the same time, each by its own writer (an AI agent)." | `Sections` (spawns `Section` per section) | per-item work, fan-out / join on `job:*` | Keys `section-<n>-r<round>`. |
| 3a | "A section is first drafted" | `Section/Draft` | agent work (writer) | Writes `section.md` (body only, no heading). |
| 3b | "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `Section/Review` | agent work (reviewer) | Variables `verdict` (`accept`/`fix`) and `notes`. |
| 3c | "and the writer revises" | `Section/Review` → `fix` → `Section/Draft` | loop (agent review the source lets give up) | Reason = the notes. |
| 3d | "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it." | `Section/Review` trigger: at `fixRounds = 2` a `fix` verdict → `accepted` with `remainingNotes` | bound of 3c | Up to 3 drafts and 3 reviews per section. |
| 3e | (engine) the verdict must be `accept` or `fix` | `Section/Review` → `unclear` → `Section/Review` | counted in the 3d bound (code.md) | At the bound an unusable verdict is accepted with notes too. |
| 3f | (engine) results back to the parent (SKILL rule 4) | `Section/Publish` | code | Shared `sections/<n>.md` and `sections/<n>.json` (notes). |
| 4 | "When every section is accepted" | `Sections` trigger (join) | join | Waits for this round's keys all `done`. |
| 4a | "the sections are joined in outline order under the title" | `Collect` (body) and `Assemble` (report) | code | `body.md` holds sections in outline order, each under `## <heading>`. |
| 4b | "with an introduction and a conclusion written by the assistant" | `WriteFrame` | agent work | `intro.md`, `conclusion.md`. |
| 4c | "Remaining reviewer notes are listed in an appendix." | `Assemble` | code | `## Appendix: remaining reviewer notes` (only when there are notes; else no appendix). |
| 5 | "The requester approves the report or asks for changes to named sections" | `FinalApproval` | person's step (form `final`: `decision` approve/changes, `sections`, `changes`) | Shows `report.md`. |
| 5a | "named sections" (names not in the outline / empty changes) | `FinalApproval` → `unusable` → `FinalApproval` | loop (asked until given) | Sections by number or heading, comma-separated, checked against the outline. |
| 5b | "only those sections go through step 3 again before the report is assembled again" | `FinalApproval` → `revise` → `Sections` (only `redo`) → `Collect` … | loop a person drives (unbounded) | Redone children get `changes` and `previous`; untouched sections keep their shared text. |

## Ends

| End | Source | Routes into it | What it requires (checked on every route) |
|---|---|---|---|
| `approved` | "The report ends approved" | `FinalApproval` approve | `report.md` exists with the title, introduction, every section in order, conclusion (paths check `report.md`); `finalReview.decision = approve`. |
| `abandoned` | "or abandoned when the requester cancels at the outline or at the final approval" | `Abandoned` (pass-through) from: `ApproveOutline` decline, `FinalApproval` decline, `Brief` decline | `status` names where: `cancelledAtOutline`, `cancelledAtFinal`, `cancelledAtBrief`. Cancel = declining the form (chart.md). |
| `checkFailed` | (engine) bound of loop 2a | `DraftOutline` | `outlineTries = 3`; no outline approved. |
| `childFailed` | (engine) a section's agent failed (SKILL rule 5) | `Sections` | The section child ended `failed`. |
| `failed` | (engine) `DraftOutline` / `WriteFrame` agent failed or timed out | root | — |

## Sentences moved or left out

- "A requester asks for a technical report" — the start; no parameter (`Brief` asks everything).
- `Brief` decline: the source names no cancel at the brief. patterns.md "Declines": to the source's end that is not a success → `abandoned` with `status: "cancelledAtBrief"` (RESULT.md).
- "the assistant" (outline, introduction, conclusion) — agent states `DraftOutline`, `WriteFrame`; "writer"/"reviewer" — agents in `Section`.
- Timeouts: every agent state has `timeout`; `timedOut` routed where `failed` goes (in `Section` via a `Fail` leaf, so the parent sees `childFailed`).

## Required contents → carriers

| Required content | Carried by | Written by |
|---|---|---|
| subject, audience, questions | `brief` {subject, audience, questions[]} | `Brief` trigger |
| outline title | `plan.title` | `DraftOutline` (agent `outline`), parsed by trigger |
| one section per question, heading, 2–3 bullets | `plan.sections[]` {question, heading, bullets[]} | same |
| section text | shared `sections/<n>.md` | `Section/Draft` → `Section/Publish` |
| remaining reviewer notes | shared `sections/<n>.json` `.notes`, root `reviewNotes` | `Section/Review` trigger → `Publish` → `Collect` |
| introduction, conclusion | `intro.md`, `conclusion.md` | `WriteFrame` |
| report | `report.md` | `Assemble` |
| named sections, the changes | `redo` (numbers), `requested` (text) | `FinalApproval` trigger |

## "Done when" checks

| Done when | Trigger that checks it |
|---|---|
| outline has a title, one section per question, each heading + 2–3 bullets | `DraftOutline` |
| outline approved | `ApproveOutline` (`decision = approve`) |
| section accepted (clean or after 2 rounds of fixes) | `Section/Review` |
| every section accepted | `Sections` (join over this round's job keys) |
| intro and conclusion written | `WriteFrame` (both files non-empty) |
| report approved | `FinalApproval` |

## Otherwise / if not

- outline sent back → `DraftOutline` (2c); reviewer lists fixes → `Section/Draft` (3c); final changes → `Sections` with only the named sections (5b).
- requester cancels → `abandoned`.

## Loops

1a Brief asked until given · 2a outline check (bounded 3) · 2c outline send-back (person) · 2d comments asked until given · 3c/3d/3e section review (bounded by 2 fix rounds) · 5a named sections asked until given · 5b final changes (person).

## People

- requester: `Brief`, `ApproveOutline`, `FinalApproval` (role `requester`).
- assistant, writer, reviewer: agents.

## Outside resources

None: the source names no repository or system. The report is the run's file `report.md`.

## Goals

Root outcome: "report.md holds the title, an introduction, one accepted section per question in outline order, a conclusion and an appendix of remaining reviewer notes, and the requester approved it; or the requester cancelled."
- the subject, audience and questions → `Brief`
- the title and section plan → `DraftOutline`, approved by `ApproveOutline`
- one accepted section per question → `Sections` (children `Section`: `Draft`, `Review`, `Publish`)
- sections in outline order under the title → `Collect`, `Assemble`
- introduction and conclusion → `WriteFrame`
- appendix of remaining notes → `Section/Review` (keeps notes) → `Collect` → `Assemble`
- approved → `FinalApproval`; cancelled → `Abandoned`

`Section` outcome: "shared sections/<n>.md holds the accepted section and sections/<n>.json its remaining notes"
- drafted → `Draft`; accepted or given up after two fix rounds → `Review`; shared → `Publish`; failure surfaced to parent → `Fail`.
