# MAPPING — Writing a technical report

Processes: `Report` (root) and `Section` (one child per section, spawned at the same time).

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 1 | "The requester gives the subject, the audience, and up to eight questions the report must answer." | `Report/Brief` | a person's step (form: subject, audience, questions one per line) |
| 1a | "up to eight questions" | `Report/Brief` `unusable` → `Brief` | asked until given: 0 or more than 8 questions re-asked with a note |
| 2 | "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)." | `Report/Outline` | agent work (assistant); trigger checks title, one section per question, 2–3 bullets each |
| 2a | "The requester approves the outline or sends it back with comments" | `Report/OutlineReview` | a person's step (approval; reject comment = the comments) |
| 2b | "the assistant revises it until it is approved" | `OutlineReview` `sendBack` → `Outline` (feedback variable) | a person's loop, unbounded |
| 3 | "Every section is written at the same time, each by its own writer (an AI agent)." | `Report/Sections` spawns `Section` per section | per-item work, in parallel; join on `job:*` |
| 3a | "A section is first drafted" | `Section/Draft` | agent work (writer) |
| 3b | "then checked by a reviewer (another AI agent) against its bullet points and the audience" | `Section/Review` | agent work (reviewer): checklist = each bullet covered, fit for the audience |
| 3c | "the reviewer either accepts it or lists what to fix, and the writer revises" | `Review` `fix` → `Draft` | an agent loop; `verdict` accept/fix, `notes` |
| 3d | "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it." | `Review` on its 3rd visit: `accepted` whatever the verdict, notes kept; `Section/Publish` writes `sections/<n>.md` and `sections/<n>.notes.md` to shared | bounded review (no `limit` event) |
| 4 | "When every section is accepted" | `Report/Sections` join | (engine) join |
| 4a | "the sections are joined in outline order under the title" | `Report/Collect` (code: `body.md`, `notes.md`) then `Report/Assemble` (code: `report.md`) | code |
| 4b | "with an introduction and a conclusion written by the assistant" | `Report/Frame` | agent work (assistant): `intro.md`, `conclusion.md` |
| 4c | "Remaining reviewer notes are listed in an appendix." | `Report/Collect` writes `notes.md`; `Assemble` puts it under `## Appendix: reviewer notes` | code |
| 5 | "The requester approves the report or asks for changes to named sections" | `Report/FinalReview` | a person's step (questions: decision approve/changes, sections, comments) |
| 5a | "only those sections go through step 3 again before the report is assembled again" | `FinalReview` `changes` → `Sections` (round 2 spawns only the named sections, with the previous text and the comments) → `Collect` → `Frame` → `Assemble` → `FinalReview` | a person's loop, unbounded |
| 5b | "named sections" not in the outline (or none named) | `FinalReview` `unusable` → `FinalReview` with a note | asked until given |
| E1 | "The report ends approved" | `Report/Approved` → `approved` | end |
| E2 | "or abandoned when the requester cancels at the outline or at the final approval" | declines of `OutlineReview` and `FinalReview` → `abandoned` | end |

## Sentences moved or left out

- "A requester asks for a technical report on a subject." — context: the process starts with the brief form; no `request` parameter (the brief holds the subject).
- "each by its own writer (an AI agent)" — the writer role; one `Draft` agent per child instance. Who starts the writers is the engine (`spawns`), not a stage.
- "the writer revises" — the same `Draft` state on its next visit, the reviewer's notes as the reason.
- Brief decline: the source names no cancel at the brief; by patterns.md "Declines" it goes to the source's non-success end `abandoned` (no outside effects anywhere). (assumed)

## Required contents → carrier

| Item | Carrier |
| --- | --- |
| subject | `brief.subject` (Brief) → Outline, Section (param `subject`), Frame |
| audience | `brief.audience` → Outline, Section (param `audience`), Review, Frame |
| questions (≤ 8) | `brief.questions` (array) → Outline (one section per question) |
| outline title | `outline.md` `# <title>` line, parsed into `plan.title` → Assemble |
| section heading + 2–3 bullets | `outline.md` `## ` / `- ` lines, parsed into `plan.sections` → Section params `heading`, `bullets` |
| section text | child `draft.md` → shared `sections/<n>.md` → Collect `body.md` → Assemble |
| remaining reviewer notes | child `notes` variable on the bounded accept → shared `sections/<n>.notes.md` → Collect `notes.md` → appendix |
| introduction, conclusion | Frame `intro.md`, `conclusion.md` → Assemble |
| requester's outline comments | `feedback` (OutlineReview reject comment) → Outline |
| requester's changes per section | `redo` (section numbers) and `changes` (comments) → Sections round 2 → Section params `previous`, `changes` |

## Done when / otherwise

| Done when | Trigger |
| --- | --- |
| brief has subject, audience, 1–8 questions | `Brief` (split lines; else `unusable`) |
| outline: a `# ` title, one `## ` section per question, 2–3 `- ` bullets each; revised after comments (changed) | `Outline` (else `revise`, `checkFailed` on the 3rd failed check) |
| outline approved | `OutlineReview` approve |
| a draft: non-empty, no `#`/`##` heading (it sits under a `##`), changed after a fix or a requester's change | `Draft` (else bounce `revise`; `checkFailed` on the 3rd bounce of the child) |
| a review: `verdict` accept or fix; fix lists notes | `Review` (else bounce) |
| a section accepted: verdict accept, or the 3rd review (two rounds of fixes) | `Review` `accepted` |
| every section accepted | `Sections` join on `job:*` for the round's keys |
| intro and conclusion written, no `#`/`##` headings | `Frame` |
| report assembled | `Assemble` (report.md exists) |
| report approved | `FinalReview` decision approve |

Otherwise: outline sent back → `Outline`; changes asked → `Sections`; declines → `abandoned`; check failures bounded → `checkFailed` (root end for the outline; in the child `Section/Failed` → `failed` → root `childFailed`); agent failures → `failed` (root) / child `failed`; `timedOut` routed (child: `TimedOut` → `failed`).

## Ends

| End | Required | Routes in |
| --- | --- | --- |
| `approved` | the requester approved report.md, which holds the title, intro, every section in outline order, conclusion and the notes appendix | `FinalReview` approve → `Approved` |
| `abandoned` | the requester cancelled; nothing assembled for approval at the outline cancel | Brief decline (assumed), OutlineReview decline, FinalReview decline |
| `checkFailed` (engine-like) | the outline broke its format three times | `Outline` |
| `childFailed` | a section's writing failed (bounded checks, agent failure, timeout) | `Sections` |
| `failed` / `timedOut` | an agent of the root failed or ran out of time | `Outline`, `Frame` |

## Loops

- Brief asked until 1–8 questions (`Brief:unusable`).
- Outline check loop (no person): bounded at 3 tries → `checkFailed`.
- Outline review loop (person): unbounded until approved or cancelled.
- Section draft/review loop: two rounds of fixes, then accepted with notes; invalid verdicts / unchanged or broken drafts bounce, `checkFailed` on the 3rd bounce.
- Final review loop (person): changes → only those sections redone → assembled again.
- Final review asked until the named sections exist (`FinalReview:unusable`).

## Cast

| Role | Kind | States |
| --- | --- | --- |
| requester | a person | Brief, OutlineReview, FinalReview |
| assistant | an agent | Outline, Frame; code states Collect, Assemble act for it |
| writer | an agent (one per section) | Section/Draft |
| reviewer | an agent (one per section) | Section/Review |

| Event | Sender |
| --- | --- |
| Brief `briefed`, `unusable`, `abandoned` | requester (unusable: the check on the requester's answer) |
| Outline `outlined`, `revise`, `checkFailed` | the check of the assistant's outline |
| OutlineReview `approved`→`outlineApproved`, `sendBack`, `abandoned` | requester |
| Sections `written` | the join |
| Collect `collected`, Assemble `assembled` | the handler |
| Frame `framed`, `revise`, `checkFailed` | the check of the assistant's intro/conclusion |
| FinalReview `reportApproved`, `changes`, `unusable`, `abandoned` | requester |
| Approved `approved` | the check that the requester approved |
| Section/Draft `drafted`, `revise`, `checkFailed` | the check of the writer's draft |
| Section/Review `fix`, `accepted`, `revise`, `checkFailed` | the reviewer (fix, accepted) / the check of its verdict (revise, checkFailed) |
| Section/Publish `published` | the handler |

## Outside resources

None: the source names no repository, tracker or document. Everything is produced inside the run.

## Goals

- Root outcome "report.md holds the title, introduction, every section in outline order, conclusion and the appendix, and the requester approved it": title ← `Outline`; sections ← `Sections` (children `Section`); order ← `Collect`; intro/conclusion ← `Frame`; appendix ← `Section/Review` notes, `Collect`; joined ← `Assemble`; approval ← `FinalReview` (requester).
- "or the requester cancelled" ← `OutlineReview`, `FinalReview` declines (and `Brief`, assumed).
- Section outcome "shared sections/<n>.md holds the accepted text, sections/<n>.notes.md the remaining notes" ← `Draft`, `Review`, `Publish`.
- Actions: propose the outline → assistant (`Outline`); revise it → assistant (`Outline` with `feedback`); draft → writer (`Draft`); review → reviewer (`Review`); revise → writer (`Draft`); join → `Collect`/`Assemble` (assistant's code); intro/conclusion → assistant (`Frame`); approvals → requester.
