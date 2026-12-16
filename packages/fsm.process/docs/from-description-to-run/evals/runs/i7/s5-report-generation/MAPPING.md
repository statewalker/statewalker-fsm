# MAPPING — Writing a technical report → `Report` (root) + `Section` (child, one per section)

## Stages

| # | Source (quoted) | State | Kind |
|---|---|---|---|
| 1 | "A requester asks for a technical report on a subject." / "The requester gives the subject, the audience, and up to eight questions" | `Report/Brief` (form `brief`: subject, audience, questions one per line) | a person's step |
| 1a | "up to eight questions" | `Report/Brief` trigger: 1–8 questions, else `unusable` back to `Brief` with the reason | decision (engine check of the form) — loop |
| 2 | "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points …)" | `Report/Outline` → variable `outline` `{ title, sections: [{ heading, bullets }] }` | agent work |
| 2a | "one section per question", "two or three bullet points" | `Report/Outline` trigger: `sections.length == questions.length`, 2–3 bullets each, else `retry` (bounded, 3 tries → `failed`) | (engine) check the source implies |
| 2b | "The requester approves the outline or sends it back with comments" | `Report/ReviewOutline` (form `outlineReview`: decision approve / sendBack, comments; shows `outline.md` written by its handler) | a person's step |
| 2c | "the assistant revises it until it is approved" | `["ReviewOutline","sendBack","Outline"]`, comments as the reason | loop (person-driven, unbounded) |
| 2d | "sends it back with comments" (a send-back without comments) | `ReviewOutline` trigger: `unusable` back to `ReviewOutline` | loop (asked until given) |
| 3 | "Every section is written at the same time, each by its own writer" | `Report/Write` spawns one `Section` per section (keys `section-<i>-r<visit>`), joins on `job:*` | per-item work (fan-out / fan-in) |
| 3a | "A section is first drafted" | `Section/Draft` → `section.md` (body, no heading) | agent work |
| 3b | "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `Section/Check` → `verdict` (accept / fix), `fixes` (one per line) | agent work |
| 3c | "and the writer revises" | `["Check","fix","Draft"]`, `fixes` as the reason | loop (agent-driven, bounded by 3d) |
| 3d | "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it." | `Section/Check` trigger: `fix` with `fixRound == 2` → `kept`; `Section/Publish` writes `sections/<i>.json` `{ notes }` beside `sections/<i>.md` | decision + code |
| 3e | (engine) "each by its own writer" → the result back to the parent | `Section/Publish`: `ctx.shared.write("sections/<i>.md")` + `sections/<i>.json` | code (engine) |
| 3f | (engine) Draft output must be a body without headings (Assemble adds them) | `Section/Draft` trigger: `retry` (bounded, 3 tries → `failed`) | (engine) check |
| 3g | (engine) verdict is accept or fix | `Section/Check` trigger: `retry` (bounded, 3 tries → `failed`) | (engine) check |
| 4 | "When every section is accepted" | `Report/Write` join: all this round's jobs `done` → `written` | (engine) join |
| 4a | "the sections are joined in outline order under the title" | `Report/Collect` (code): `body.md` = sections in outline order, each under `## <heading>`; `notes` variable | code |
| 4b | "with an introduction and a conclusion written by the assistant" | `Report/Frame` → `intro.md`, `conclusion.md` (no headings) | agent work |
| 4c | "Remaining reviewer notes are listed in an appendix." | `Report/Assemble` (code): `report.md` = `# title`, `## Introduction`, body, `## Conclusion`, `## Appendix: reviewer notes` (only when notes remain) | code |
| 5 | "The requester approves the report" | `Report/FinalReview` (form `final`: decision approve / changes, sections, comments) → `approved` | a person's step |
| 5a | "or asks for changes to named sections; only those sections go through step 3 again before the report is assembled again" | `["FinalReview","changes","Write"]` with `redo` = the named sections only and `requestComments`; Write spawns only those; Collect/Frame/Assemble run again | loop (person-driven, unbounded) |
| 5b | (a change request naming no valid section or giving no comments) | `FinalReview` trigger: `unusable` back to `FinalReview` | loop (asked until given) |
| 6 | "The report ends approved, or abandoned when the requester cancels at the outline or at the final approval." | ends `approved`, `abandoned` (declined `outlineReview` or `final`; `status` says where) | ends |

Order sentences: "joined in outline order" is the order of `Collect`, not a step.
Out of scope: none (nothing after the end; no runtime-only sentences).

## Ends

| End (root event) | Required by the source | Routes into it |
|---|---|---|
| `approved` | the requester approved the report; `report.md` has the title, an introduction, every section in outline order, a conclusion, and an appendix listing remaining reviewer notes when any remain | `FinalReview:approve` only |
| `abandoned` | the requester cancelled at the outline or the final approval; `status` = `cancelledAtOutline` / `cancelledAtFinal` | declined `outlineReview`, declined `final`; **and** declined `brief` (`status: "withdrawn"`, a decline that fits no named end: patterns.md) |
| `failed` (engine) | — (source silent) | `Outline` or `Frame` output unusable 3 times in a row, or their agent failed |
| `childFailed` (engine) | — (source silent) | a `Section` failed (Draft/Check unusable 3 times, or the agent failed) |

## Loops

| Loop | Driven by | Bound |
|---|---|---|
| `Brief` → `Brief` (`unusable`: 0 or more than 8 questions) | person | none (person's way out: decline) |
| `ReviewOutline` → `Outline` (`sendBack`) | person | none ("until it is approved") |
| `ReviewOutline` → `ReviewOutline` (`unusable`: send back without comments) | person | none |
| `Outline` → `Outline` (`retry`: wrong shape) | agent check | 3 tries → `failed` |
| `Section/Check` → `Section/Draft` (`fix`) | agent reviewer | 2 fix rounds → `kept` |
| `Section/Draft` → `Draft` (`retry`: heading in body) | agent check | 3 tries → `failed` |
| `Section/Check` → `Check` (`retry`: verdict not accept/fix) | agent check | 3 tries → `failed` |
| `Frame` → `Frame` (`retry`: heading in intro/conclusion) | agent check | 3 tries → `failed` |
| `FinalReview` → `Write` … (`changes`) | person | none |
| `FinalReview` → `FinalReview` (`unusable`) | person | none |

## People

| Person | Asking states |
|---|---|
| requester | `Brief`, `ReviewOutline`, `FinalReview` (addressee role `requester`) |
| "the assistant", writers, reviewer | AI agents: `Outline`, `Frame`, `Section/Draft`, `Section/Check` |

## Outside resources

None. The source assumes no repository, tracker or document; the report is an output file (`report.md`) of the run. No fixtures.

## Declines

| Form | Decline goes to |
|---|---|
| `brief` | `abandoned`, `status: "withdrawn"` (source names no cancel at the brief; the non-success end) |
| `outlineReview` | `abandoned`, `status: "cancelledAtOutline"` |
| `final` | `abandoned`, `status: "cancelledAtFinal"` |

## Goals

Root `Report` outcome: "report.md holds the approved report (title, introduction, one section per question in outline order, conclusion, appendix of remaining reviewer notes when any), or status says where the requester abandoned it."

- the subject, audience and questions are known → `Brief`
- a title and one section per question (heading, 2–3 bullets) → `Outline`, checked by its trigger
- the outline is the requester's approved one → `ReviewOutline` (loop back to `Outline`)
- each section's text, reviewed against its bullets and the audience → `Write` (children `Section`: `Draft`, `Check`, `Publish`)
- sections in outline order under their headings → `Collect`
- introduction and conclusion → `Frame`
- the whole report with the appendix of remaining notes → `Assemble`
- the report is approved, or only the named sections are rewritten → `FinalReview` (loop back to `Write`)
- status says where the requester abandoned it → `Brief` (withdrawn), `ReviewOutline` (cancelledAtOutline), `FinalReview` (cancelledAtFinal)

Child `Section` outcome: "shared sections/<index>.md holds the accepted section body and sections/<index>.json the reviewer's remaining notes."

- a body covering the bullets for the audience → `Draft`
- accepted, or fixed at most twice and then kept with the notes → `Check` (loop to `Draft`)
- the text and notes in the shared data → `Publish`

Every child serves a fact; every fact has a child.
