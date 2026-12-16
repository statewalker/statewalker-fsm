# MAPPING: "Writing a technical report" → `Report` (root) + `Section` (child per section)

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 1 | "A requester asks for a technical report on a subject." / "The requester gives the subject, the audience, and up to eight questions" | `Report/Brief` (form `brief`: subject, audience, questions one per line) | a person's step; asked until given (0 or more than 8 questions → `unusable`, back to `Brief`) |
| 2 | "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)" | `Report/Outline` | agent work: `outline.md` + variable `outline` (title, sections[heading, bullets]) |
| 2a | "one section per question", "two or three bullet points" | `Report/Outline` trigger | check (engine): sections = questions, in question order; 2–3 bullets each; a heading each; a title. Bounded no-person loop (`retry`, `checkFailed` on the 3rd failure) |
| 3 | "The requester approves the outline or sends it back with comments" | `Report/ApproveOutline` (form `outlineReview`: decision approve / sendBack, comments) | a person's choice with text |
| 4 | "the assistant revises it until it is approved" | `ApproveOutline --sendBack--> Outline` | loop driven by a person (unbounded); comments kept in `outlineComments`, an input of `Outline` |
| 5 | "Every section is written at the same time, each by its own writer" | `Report/Write` spawns one `Section` child per section, joins on `job:*` | per-item work, in parallel |
| 6 | "A section is first drafted" | `Section/Draft` | agent work: `section.md` (body, no heading) |
| 7 | "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `Section/Review` | agent work: `verdict` (accept / fix) + `review.md` (what to fix) |
| 8 | "and the writer revises" | `Review --fix--> Draft` (reason = `review.md`) | loop, no person; bounded by the source |
| 9 | "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it." | `Review --limit--> Publish` on the 3rd review still asking for fixes; `remainingNotes` | bound of row 8 |
| 10 | (engine) a child gives its parent only how it ended | `Section/Publish` writes `shared:sections/<i>.md` + `sections/<i>.json` (heading, notes) | code |
| 11 | "When every section is accepted" | `Report/Write` trigger: every job of this round `done` | join (engine) |
| 12 | "the sections are joined in outline order under the title" | `Report/Collect` (`body.md`, `notes.md`) then `Report/Assemble` (`report.md`) | code |
| 13 | "with an introduction and a conclusion written by the assistant" | `Report/Frame` (`intro.md`, `conclusion.md`) | agent work |
| 14 | "Remaining reviewer notes are listed in an appendix." | `Report/Assemble`: `## Appendix: remaining reviewer notes` from `notes.md` (only when there are notes) | code |
| 15 | "The requester approves the report" | `Report/FinalApproval` (form `final`: decision approve / changes, sections, comments) `--approve-->` end `approved` | a person's choice |
| 16 | "or asks for changes to named sections; only those sections go through step 3 again before the report is assembled again" | `FinalApproval --changes--> Write` with `redo` = the named sections; `Write` spawns only those, passing `changes` and `previous` | loop driven by a person (unbounded); a section name that matches none → `unusable`, asked again |
| 17 | "abandoned when the requester cancels at the outline or at the final approval" | decline of `outlineReview` / `final` → `Report/Abandon` → end `abandoned` (`status`) | a person's decline |
| 18 | (engine) decline of `brief` (no end named for it) | → `Abandon`, `status: "withdrawn"` | patterns.md: a requester withdrawing goes to the not-success end |
| 19 | (engine) a pass-through for every way to `abandoned` | `Report/Abandon` | code (pass-through) |

### Required contents (one row each, carrier → writer)

| Content | Carried by | Written by |
| --- | --- | --- |
| subject | `brief.subject` | `Brief` |
| audience | `brief.audience` → child parameter `audience` | `Brief` |
| questions (1–8) | `brief.questions` (array) | `Brief` |
| outline title | `plan.title` (parsed from agent's `outline`) | `Outline` |
| section heading + 2–3 bullets | `plan.sections[i]` → child parameters `heading`, `bullets` | `Outline` |
| requester's outline comments | `outlineComments` | `ApproveOutline` |
| section text | `section.md` → `shared:sections/<i>.md` | `Draft`, `Publish` |
| reviewer's fixes | `review.md` (reason of the next `Draft` visit) | `Review` |
| remaining notes | `remainingNotes` → `shared:sections/<i>.json` → `notes.md` | `Review` trigger, `Publish`, `Collect` |
| introduction / conclusion | `intro.md`, `conclusion.md` | `Frame` |
| the report | `report.md` | `Assemble` |
| sections to change + what to change | `redo`, `changeRequest` → child parameters `changes`, `previous` | `FinalApproval`, `Write` |

## "Done when" checks

| Kind of item | Done when (source) | Checked by |
| --- | --- | --- |
| brief | subject, audience, up to eight questions | `Brief` trigger (schema `minLength`; 1..8 non-empty lines) |
| outline | a title, one section per question, each heading + 2–3 bullets | `Outline` trigger |
| outline (requester) | approved | `ApproveOutline` trigger (`approve`) |
| section | reviewer accepts, or two fix rounds done | `Review` trigger (`accept` / `fix` / `limit`; verdict outside accept/fix → `failed`) |
| all sections | every section accepted | `Write` trigger (all this round's jobs `done`) |
| report | joined in outline order under the title, intro, conclusion, appendix | `Collect`/`Assemble` (code, order by index); `Frame` trigger (both files non-empty) |
| report (requester) | approved | `FinalApproval` trigger |

## Ends

| End | Required by the source | Routes into it |
| --- | --- | --- |
| `approved` | the report approved by the requester; `report.md` holds title, introduction, sections, conclusion (+ appendix when notes remain) | `FinalApproval --approve-->` |
| `abandoned` | the requester cancelled; `status` says where | `ApproveOutline` decline (`cancelledAtOutline`), `FinalApproval` decline (`cancelledAtFinal`), `Brief` decline (`withdrawn`, engine), `Outline` `checkFailed` (`outlineCheckFailed`, engine: the bounded check's not-success end) |
| `failed` / `childFailed` (engine) | not named by the source | an agent failing (`Outline`, `Frame`, a `Section`'s `Draft`/`Review`), a child failing → `Write --childFailed-->` |

## Loops

1. `Brief` asked until given (unusable question list) — person-driven.
2. `Outline` ↔ `ApproveOutline` (sendBack with comments) — person-driven, unbounded ("until it is approved").
3. `ApproveOutline` asked until given (sendBack without comments → `unclear`).
4. `Outline` self-check (`retry`) — no person, bounded: `checkFailed` on the 3rd failure → `abandoned`.
5. `Section`: `Draft` → `Review` → `Draft` — no person, bounded at two fix rounds (`limit`).
6. `FinalApproval` → `Write` → … → `FinalApproval` (changes to named sections) — person-driven, unbounded.
7. `FinalApproval` asked until given (changes naming no known section, or no comments → `unusable`).

## People

| Person | Asking state |
| --- | --- |
| requester | `Brief`, `ApproveOutline`, `FinalApproval` |
| "the assistant" | not a person: agent states `Outline`, `Frame` |
| writer, reviewer (AI agents) | agent states `Section/Draft`, `Section/Review` |

## Outside resources

None: the source names no repository, tracker or document; everything lives in the run.

## Goals (step 3)

Root outcome: "report.md holds the approved report (title, introduction, one section per question in outline order, conclusion, appendix of remaining reviewer notes), or the run ends abandoned with `status` saying where".

- a brief with subject, audience, 1–8 questions → `Brief`
- an outline (title, one section per question, 2–3 bullets each), approved by the requester → `Outline`, `ApproveOutline`
- every section written and accepted (or accepted at the bound with notes) → `Write` (+ `Section/Draft`, `Section/Review`, `Section/Publish`)
- the sections in outline order, notes in an appendix → `Collect`
- introduction and conclusion → `Frame`
- report.md assembled under the title → `Assemble`
- the report approved, or changes to named sections → `FinalApproval`
- abandoned with `status` → `Abandon` (fed by the declines and the outline check's bound)

`Section` outcome: "shared `sections/<i>.md` holds the accepted section body and `sections/<i>.json` its remaining reviewer notes (empty when the reviewer accepted)".

- a draft covering the bullets for the audience → `Draft`
- accepted, or fixes listed; accepted as is after two fix rounds → `Review`
- result handed to the parent → `Publish`
