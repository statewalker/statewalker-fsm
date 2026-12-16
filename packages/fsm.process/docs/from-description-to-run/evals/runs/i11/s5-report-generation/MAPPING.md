# MAPPING — Writing a technical report → `Report` + `Section`

Source: `evals/scenarios/s5-report-generation/source.md`. Library: `processes/Report` (root) and
`processes/Section` (one child per section, spawned by `Report/Sections`).

## Rows

| # | Source (quoted) | State | Kind |
|---|---|---|---|
| 1 | "A requester asks for a technical report on a subject." | `Report` (root) | the process |
| 2 | "The requester gives the subject, the audience, and up to eight questions" | `Brief` (form `brief`: subject, audience, questions one per line) | a person's step |
| 3 | "up to eight questions the report must answer" | `Brief` trigger: 1–8 non-empty lines, else `unusable` back to `Brief` with `briefNote` | asked until given (loop) |
| 4 | "The assistant proposes an outline: a title and one section per question" | `DraftOutline` (agent: `outline.md` + variable `outline`) | agent work |
| 5 | "(each section with a heading and two or three bullet points of what it will say)" | `DraftOutline` checklist; trigger checks: a title, one section per question, each with a heading and 2–3 bullets; else `redo` (bounded, `outlineTries`), third failure `checkFailed` | agent work + check (engine) |
| 6 | "The requester approves the outline or sends it back with comments" | `ApproveOutline` (form `outline`: decision approve / sendBack, comments; shows `outline.md`) | a person's step |
| 7 | "sends it back with comments" (comments required for a send-back) | `ApproveOutline` trigger: sendBack with no comments → `unclear` back to `ApproveOutline` with `outlineNote` | asked until given (loop) |
| 8 | "the assistant revises it until it is approved" | `["ApproveOutline","sendBack","DraftOutline"]`, comments as reason and as `outlineComments` (input of `DraftOutline`) | loop (person-driven, unbounded) |
| 9 | "Every section is written at the same time, each by its own writer (an AI agent)." | `Sections` spawns one `Section` child per section (`section-<slot>-r<round>`), joins on `job:*` | per-item work, parallel |
| 10 | "A section is first drafted" | `Section/Draft` (agent: `section.md`) | agent work |
| 11 | "then checked by a reviewer (another AI agent) against its bullet points and the audience" | `Section/Review` (agent: `review.md`, variables `verdict`, `notes`) | agent work |
| 12 | "the reviewer either accepts it or lists what to fix" | `Review` trigger: `verdict` accept → `accept`; fix + notes → `fix`; any other verdict, or fix with no notes → `failed` at once (the reviewer's output is unusable; the child fails, the parent gets `childFailed`) | decision on agent output |
| 13 | "and the writer revises" | `["Review","fix","Draft"]`, the notes as reason (prompt's "How the previous visit ended") | loop (agent-driven) |
| 14 | "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it." | `Review` trigger at its 3rd visit (two fixes done): `accept` whatever the verdict, `remainingNotes` = the notes (else `""`); `Publish` writes `shared:/sections/<slot>.json` with the notes beside `sections/<slot>.md` | loop bound |
| 15 | (child result to parent) | `Section/Publish` (code): `shared:/sections/<slot>.md` + `.json` | (engine) serves rows 14, 17 |
| 16 | "When every section is accepted" | `Sections` trigger: every key in `pending` has `job` `done` → `written` | join (engine) |
| 17 | "the sections are joined in outline order under the title" | `Collect` (code: reads shared sections in outline order into `sectionTexts`) + `Compose` (code: `report.md`) | code |
| 18 | "with an introduction and a conclusion written by the assistant" | `Frame` (agent: `introduction.md`, `conclusion.md`) | agent work |
| 19 | "Remaining reviewer notes are listed in an appendix." | `Compose`: `## Appendix: remaining reviewer notes` in `report.md` (one entry per section with notes, else "None.") | code |
| 20 | "The requester approves the report" | `FinalApproval` (form `final`: decision approve / changes, sections, comments; shows `report.md`) → `approved` | a person's step |
| 21 | "or asks for changes to named sections" | `FinalApproval` trigger: changes with valid section numbers and comments → `changes` (`redo` = the slots, `changeRequest` = comments); without them → `unclear` back to `FinalApproval` with `finalNote` | person's step + asked until given (loop) |
| 22 | "only those sections go through step 3 again" | `["FinalApproval","changes","Sections"]`; `Sections` on a later visit spawns only the `redo` slots, each with `changes` and `previous` text | loop (person-driven, unbounded), per-item work |
| 23 | "before the report is assembled again" | `Sections → Collect → Frame → Compose → FinalApproval` again | loop |
| 24 | "The report ends approved" | root end `approved` (`status: "approved"`) | end |
| 25 | "or abandoned when the requester cancels at the outline" | `ApproveOutline` declined → `abandoned` (`status: "cancelledAtOutline"`) | end |
| 26 | "or at the final approval" | `FinalApproval` declined → `abandoned` (`status: "cancelledAtFinal"`) | end |
| 27 | (not in source) the brief form can be declined | `Brief` declined → `abandoned` (`status: "withdrawn"`): the source's only non-success end (patterns.md, decline) | end (engine) |
| 28 | (not in source) agent failure / timeout | `DraftOutline`, `Frame`: `failed`/`timedOut` → root ends `failed`/`timedOut`; `Section/Draft`, `Review`: `failed` → child ends `failed` → parent `childFailed` → root ends `childFailed`; `timedOut` → `Section/TimedOut` leaf returning `failed` | (engine) |
| 29 | (not in source) outline check loop bound | `DraftOutline` `checkFailed` on the 3rd failed check → root ends `checkFailed` | (engine) |

The section's number (`slot`) is its question's position (1-based): "one section per question" and
"in outline order" make outline order = question order.

### Required contents → the variable or file that carries them

- Brief: subject → `brief.subject`; audience → `brief.audience`; questions → `questionList` (from `brief.questions`).
- Outline: title → `outlinePlan.title`; sections → `outlinePlan.sections[i].heading`, `.bullets` (2–3); also `outline.md` for the requester.
- Section: text → `section.md` → `shared:/sections/<slot>.md`; remaining notes → `remainingNotes` → `shared:/sections/<slot>.json`.
- Report: title (`# <title>`), introduction (`introduction.md`), sections in outline order (`## <heading>`), conclusion (`conclusion.md`), appendix (`## Appendix: remaining reviewer notes`) → `report.md`.

## "Done when" checks

| Item | Done when (source) | Trigger that checks it |
|---|---|---|
| Brief | subject, audience, 1–8 questions | `Brief` (schema minLength + line count 1..8, no blank-only text) |
| Outline (draft) | a title, one section per question, heading + 2–3 bullets each | `DraftOutline` |
| Outline | approved by the requester | `ApproveOutline` (`approve`) |
| Section (first and redone) | reviewer accepts, or two fix rounds done | `Section/Review` |
| All sections | every section accepted | `Sections` (join on `job:*` over this round's `pending` keys) |
| Report | approved by the requester | `FinalApproval` (`approve`) |

## Ends

| End | Required | Routes in, each checked |
|---|---|---|
| `approved` | an assembled `report.md` (title, introduction, sections, conclusion, appendix) approved | `FinalApproval:approved` (only route) |
| `abandoned` | the requester cancelled; `status` says where | `ApproveOutline` decline (`cancelledAtOutline`), `FinalApproval` decline (`cancelledAtFinal`), `Brief` decline (`withdrawn`) |
| `checkFailed` (engine) | the outline never met its shape in 3 tries | `DraftOutline:checkFailed` |
| `childFailed` (engine) | a section's writer or reviewer failed | `Sections:childFailed` |
| `failed` / `timedOut` (engine) | an agent failed | `DraftOutline`, `Frame` |

## Loops

1. `Brief` asked until 1–8 questions (`unusable`): person, unbounded.
2. `DraftOutline` check `redo` (`outlineTries`, reset by `ApproveOutline`'s sendBack and by `Brief`): agent, bounded at 3 failed checks.
3. `ApproveOutline` sendBack → `DraftOutline`: person, unbounded.
4. `ApproveOutline` asked until a send-back has comments (`unclear`): person, unbounded.
5. `Section` Review `fix` → Draft: agent, bounded (two fix rounds, then accepted as is).
6. `FinalApproval` changes → `Sections` (only named sections): person, unbounded.
7. `FinalApproval` asked until a change request names sections and says what (`unclear`): person, unbounded.

## People

- The requester: `Brief`, `ApproveOutline`, `FinalApproval` (role `requester`).
- "the assistant": agent states `DraftOutline`, `Frame`. Writers and reviewers: agent states `Section/Draft`, `Section/Review`.

## Outside resources

None: the subject is given as text in the brief; agents write from their own knowledge. No fakes
(`fixtures/` not needed).

## Out of scope

Nothing. (Publishing or sending the approved report is not in the source.)

## Goals

Root `Report` outcome: "report.md holds the title, an introduction, one section per question in
outline order, a conclusion and an appendix of remaining reviewer notes, and the requester approved
it; or the requester cancelled (status says where)".

- report.md exists with the title → `Compose` (from `DraftOutline`'s `outline`, approved by `ApproveOutline`).
- an introduction and a conclusion → `Frame`.
- one section per question, in outline order → `Sections` (children `Section`) + `Collect` + `Compose`.
- appendix of remaining notes → `Section/Review` (`remainingNotes`) + `Section/Publish` + `Compose`.
- the requester approved → `FinalApproval`.
- the requester cancelled, `status` → `Brief`, `ApproveOutline`, `FinalApproval` (declines).
- the questions the report must answer → `Brief`.

`Section` outcome: "shared sections/<slot>.md holds the accepted section text, and sections/<slot>.json
the reviewer's remaining notes (empty when accepted clean)".

- the section text → `Draft`; accepted → `Review`; shared → `Publish`; notes → `Review` (`remainingNotes`) + `Publish`.
- `TimedOut` serves the engine rule (a timed-out writer fails the child).

Every child serves a fact above.
