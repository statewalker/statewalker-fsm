# MAPPING — Writing a technical report

Two processes: `Report` (root) and `Section` (one child per section, spawned by `Report/Sections`).

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 1 | "A requester asks for a technical report on a subject." / "The requester gives the subject, the audience, and up to eight questions" | `Report/Brief` (form `brief`: subject, audience, questions one per line) | person's step |
| 1a | "up to eight questions" | `Report/Brief` trigger: 1–8 non-empty lines, else `unusable` back to `Brief` (asked until given) | person's step (loop) |
| 2 | "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)" | `Report/Outline` (agent: `outline.md` + variable `outline` {title, sections[{question, heading, bullets[]}]}) | agent work |
| 2a | "one section per question", "two or three bullet points" | `Report/Outline` trigger: one section per question, heading non-empty, 2–3 bullets; else `incomplete` back to `Outline` (bounded: 3rd failed check → `failed`) (engine) | agent check loop |
| 2b | "The requester approves the outline or sends it back with comments; the assistant revises it until it is approved." | `Report/ApproveOutline` (form `outlineReview`: decision approve/sendBack + comments; shows `outline.md`) → `sendBack` to `Outline` with the comments as reason; sendBack with no comments → `unclear` (asked again) | person's step (loop, unbounded: the person drives it) |
| 3 | "Every section is written at the same time, each by its own writer (an AI agent)." | `Report/Sections` spawns one `Section` child per section of the round, joins on `job:*` | per-item work (fan-out) |
| 3a | "A section is first drafted" | `Section/Draft` (agent writer: `section.md`, starting `## <heading>`) | agent work |
| 3a' | (engine) the draft must be under the outline's heading so the assembly keeps outline order | `Section/Draft` trigger: first line is `## <heading>`, else `bad` back to `Draft` (bounded: 3rd failed check → `failed`) | agent check loop |
| 3b | "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `Section/Review` (agent reviewer: variables `verdict` accept/fix, `notes`) | agent work |
| 3b' | (engine) a verdict outside accept/fix, or fix without notes | `Section/Review` trigger: `bad` back to `Review` (bounded: 3rd → `failed`) | agent check loop |
| 3c | "and the writer revises" | `Review` → `fix` → `Section/Draft` again, the notes as reason | agent loop (no person) |
| 3d | "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it." | `Section/Review` trigger: `fix` while `fixRound < 2`; at the 3rd review a `fix` verdict → `limit` with `remainingNotes` kept | bound of the loop |
| 3e | (engine) "kept beside it": the child's result to the parent | `Section/Publish` (code): `shared/sections/<n>.md` and `shared/sections/<n>.json` {heading, notes} | code (publish) |
| 4 | "When every section is accepted" | `Report/Sections` join (all this round's jobs `done`) | wait (join) |
| 4a | "the sections are joined in outline order under the title" | `Report/Collect` (code: reads the shared sections in outline order into `sections`) then `Report/Assemble` (code: writes `report.md`) | code |
| 4b | "with an introduction and a conclusion written by the assistant" | `Report/Frame` (agent: `intro.md`, `conclusion.md`) | agent work |
| 4c | "Remaining reviewer notes are listed in an appendix." | `Report/Assemble`: `## Appendix: remaining reviewer notes` in `report.md`, one entry per section with notes | code |
| 5 | "The requester approves the report or asks for changes to named sections" | `Report/FinalApproval` (form `final`: decision approve/changes, `sections` (numbers or headings), `changes`; shows `report.md`) | person's step |
| 5a | "only those sections go through step 3 again" | `FinalApproval` → `changes` → `Report/Sections` with `toWrite` = the named sections; new children get `previous` (the current text) and `changes` | per-item work (subset) |
| 5b | "before the report is assembled again" | `Sections` → `Collect` → `Frame` → `Assemble` → `FinalApproval` again | loop (person-driven, unbounded) |
| 5c | (engine) named sections must exist, changes must say what | `FinalApproval` trigger: unknown section or empty changes → `unclear`, asked again | person's step (loop) |
| E1 | "The report ends approved" | root end `approved` (from `FinalApproval`) | end |
| E2 | "or abandoned when the requester cancels at the outline or at the final approval" | root end `abandoned` (declined `outlineReview` or `final`) | end |

## Ends

- `approved`: only from `FinalApproval` approving; `report.md` holds the title, introduction, every section in outline order, conclusion, and an appendix when notes remain. Checked on every route into it (happy, outline loop, section loops, change loop).
- `abandoned`: from a declined `outlineReview` (`status: "cancelledAtOutline"`), a declined `final` (`status: "cancelledAtFinal"`), and a declined `brief` (`status: "withdrawn"`: the source names no cancel at the brief; a requester withdrawing goes to the non-success end, patterns.md).
- `failed` (engine): the outline agent fails or its check fails three times; the Frame agent fails. `childFailed` (engine): a section's writer or reviewer fails (its check three times, or the agent fails/times out). The source says nothing; the run stops.

## Loops

1. Brief asked until given (1–8 questions). Person-driven.
2. Outline send-back (requester's comments) until approved. Person-driven, unbounded. Also `unclear` (send back without comments) asked again.
3. Outline check (agent output wrong) — bounded, 3 tries.
4. Section fix rounds (reviewer → writer) — bounded by the source: two fix rounds.
5. Section Draft check, Section Review check — bounded, 3 tries.
6. Final approval → changes → sections again → reassembly. Person-driven, unbounded. Also `unclear` asked again.

## People

- requester: `brief`, `outlineReview`, `final` (role `requester`).
- "the assistant": an AI agent (Outline, Frame); writers and reviewers: AI agents.

## Outside resources

None. The report is written into the run's files (`report.md`); nothing is posted anywhere.

## Out of scope

- What happens to the approved report after it is approved (publishing): not in the source.

## Goals

Root outcome: "report.md is approved by the requester, or the requester cancelled (abandoned)".
- the brief (subject, audience, 1–8 questions) → `Brief`
- an outline the requester approved, one section per question → `Outline`, `ApproveOutline`
- every section written, reviewed, accepted (or accepted as is after two fix rounds with notes) → `Sections` (children `Section/Draft`, `Section/Review`, `Section/Publish`)
- the sections in outline order with title → `Collect`, `Assemble`
- introduction and conclusion → `Frame`
- appendix of remaining notes → `Collect` (reads the notes), `Assemble`
- approval, or changes to named sections → `FinalApproval`
- abandoned on a cancel → `ApproveOutline`, `FinalApproval` (and `Brief` for a withdrawal)

Section outcome: "shared/sections/<n>.md holds the accepted section and <n>.json its remaining notes".
- drafted/revised text → `Draft`
- accepted, or the limit reached with notes kept → `Review`
- result to the parent → `Publish`
