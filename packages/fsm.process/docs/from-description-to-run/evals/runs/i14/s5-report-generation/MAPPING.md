# MAPPING: Writing a technical report → `Report` + `Section`

Source: `evals/scenarios/s5-report-generation/source.md`.

## Stages

| # | Source words | State | Kind | Notes |
| --- | --- | --- | --- | --- |
| 0 | "A requester asks for a technical report on a subject." | `Report` (root) | process | the requester starts it; nothing is given at start (no parameters) |
| 1 | "The requester gives the subject, the audience, and up to eight questions the report must answer." | `Report/Brief` | a person's step (form `brief`) | questions: one per line, split in the trigger; 0 or more than 8 → asked again (loop L1); decline → `abandoned` (status `cancelled at brief`, patterns "Declines": the source's non-success end) |
| 2a | "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)." | `Report/Outline` | agent work (assistant) | writes `outline.md` (`# title`, `## heading` per question, `- bullet` 2–3 each); trigger parses it into `plan` and checks the shape (loop L2, bounded: `checkFailed` on the 3rd failed check) |
| 2b | "The requester approves the outline or sends it back with comments; the assistant revises it until it is approved." | `Report/ApproveOutline` | a person's step (form `outlineReview`) | `approve` → Sections; `sendBack` (comments required, else asked again) → Outline with `outlineFeedback` (loop L3, unbounded: a person drives it); decline = cancel → `abandoned` |
| 3a | "Every section is written at the same time, each by its own writer (an AI agent)." | `Report/Sections` | per-item work (fan-out), spawns `Section` | one child per section, keys `section-<n>-r<visit>`; join on `job:*` for this round's keys |
| 3b | "A section is first drafted," | `Section/Draft` | agent work (writer) | writes `section.md` |
| 3c | "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix, and the writer revises." | `Section/Review` | agent work (reviewer) | returns `verdict` (`accept`/`fix`) and `notes`; `fix` → Draft with the notes as reason (loop L4) |
| 3d | "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it." | `Section/Review` (bound) → `Section/Publish` | bound of L4 | a third `fix` verdict (two fix rounds done) sends `accepted` like a clean review; the notes are kept (`keptNotes`) and published beside the section (`shared/sections/<n>.json`) |
| 3e | (engine) "each by its own writer" / results back to the report | `Section/Publish` | code | copies `section.md` and the kept notes to the run's shared data (SKILL rule 4) |
| 4a | "When every section is accepted," | `Report/Sections` trigger | join (engine) | waits for every key of this round `done` |
| 4b | "the sections are joined in outline order under the title" | `Report/Collect` | code | reads the shared sections in outline order into `body.md`; gathers `reviewNotes` |
| 4c | "with an introduction and a conclusion written by the assistant." | `Report/Frame` | agent work (assistant) | writes `intro.md`, `conclusion.md` from the brief, plan and `body.md` |
| 4d | "the sections are joined … under the title, with an introduction and a conclusion … Remaining reviewer notes are listed in an appendix." | `Report/Assemble` | code | writes `report.md`: `# title`, `## Introduction`, sections, `## Conclusion`, `## Appendix: remaining reviewer notes` (only when there are notes) |
| 5a | "The requester approves the report or asks for changes to named sections;" | `Report/FinalApproval` | a person's step (form `final`, shows `report.md`) | `approve` → `approved`; `changes` with section numbers or headings and comments; a name not in the outline, none named, or no comments → asked again (loop L5); decline = cancel → `abandoned` |
| 5b | "only those sections go through step 3 again before the report is assembled again." | `Report/Sections` (visit ≥ 2) → Collect → Frame → Assemble → FinalApproval | loop L6 (unbounded, the requester drives it) | `redo` lists the named sections; only those are spawned again with `changes` (the comments) and `previous` (their accepted text); the others keep their shared text |
| 6 | "The report ends approved," | end `approved` | end | requires: the requester approved `report.md` (status `approved`) |
| 7 | "or abandoned when the requester cancels at the outline or at the final approval." | end `abandoned` | end | requires: status naming where (`cancelled at outline` / `cancelled at final approval`; `cancelled at brief` for a declined brief, patterns "Declines") |

## Sentences moved or left out

- "A requester asks for a technical report on a subject." The subject comes in the Brief form, not as a start parameter: the source has the requester "give" it in step 1.
- "Every section is written at the same time": the engine runs children in parallel; no concurrency limit is set.
- "with the reviewer's remaining notes kept beside it": "beside" = `shared/sections/<n>.json` next to `shared/sections/<n>.md`, then the appendix.

## Lists of required contents

| Item | Carried by | Written by |
| --- | --- | --- |
| brief: subject | `brief.subject` | Brief trigger |
| brief: audience | `brief.audience` | Brief trigger |
| brief: up to eight questions | `brief.questions` (array, 1–8) | Brief trigger |
| outline: title | `outline.md` `# ` line → `plan.title` | Outline (agent), parsed by its trigger |
| outline: one section per question | `outline.md` `## ` lines → `plan.sections[]` | Outline |
| section: heading | `plan.sections[n].heading` → Section param `heading` | Outline |
| section: 2–3 bullet points | `plan.sections[n].bullets` → Section param `bullets` | Outline |
| report: title | `report.md` `# ` line | Assemble |
| report: introduction | `intro.md` → `report.md` `## Introduction` | Frame / Assemble |
| report: sections in outline order | `shared/sections/<n>.md` → `body.md` → `report.md` | Section/Publish, Collect, Assemble |
| report: conclusion | `conclusion.md` → `report.md` `## Conclusion` | Frame / Assemble |
| report: appendix of remaining notes | `shared/sections/<n>.json.notes` → `reviewNotes` → `report.md` `## Appendix: remaining reviewer notes` | Review trigger (`keptNotes`), Publish, Collect, Assemble |

## "Done when"s

| Done when | Applies to | Checked by |
| --- | --- | --- |
| the outline has a title and one section per question, each with a heading and 2–3 bullets | outline | `Outline` trigger (parse of `outline.md`) |
| the outline is approved | outline | `ApproveOutline` trigger (`approve`) |
| the section is accepted by the reviewer, or two rounds of fixes are done | each section | `Review` trigger (`accepted`) |
| every section is accepted | all sections of a round | `Sections` trigger (join over `pending`) |
| the report is approved | report | `FinalApproval` trigger |

## Otherwise / if not

- Outline "or sends it back with comments" → `sendBack` to Outline.
- Reviewer "or lists what to fix" → `fix` to Draft (below the bound), else `accepted` with notes.
- Final "or asks for changes to named sections" → `changes` to Sections (redo only those).
- Brief with no question or more than eight → `unusable` back to Brief (the source says "up to eight").
- (engine) an outline failing its shape check → `redo` to Outline, `checkFailed` on the 3rd failed check → root end `checkFailed`.
- (engine) a writer that leaves `section.md` unchanged after a fix request, or a reviewer verdict other than accept/fix (or `fix` without notes) → back to the same agent, counted in `bounces`; the 3rd → `checkFailed` → `Section/Abort` → `failed` → parent `childFailed`.
- (engine) `failed`/`timedOut` of Outline and Frame → root ends `failed`/`timedOut`; of Draft/Review → `Section/Abort` (`failed`) → parent `childFailed` → root ends `childFailed`. `childFailed` has no domain wording.

## Ends

| End | Source requires | Routes into it | Checked |
| --- | --- | --- | --- |
| `approved` | the requester approved the report | FinalApproval `approve` | status `approved`, `report.md` with title, intro, sections, conclusion |
| `abandoned` | the requester cancelled at the outline or at the final approval | ApproveOutline decline, FinalApproval decline, Brief decline (added) | status names where |
| `checkFailed` (engine) | — | Outline shape failed 3 times | — |
| `childFailed` (engine) | — | a Section failed | — |
| `failed` / `timedOut` (engine) | — | Outline / Frame agent failure | — |

## Loops

- L1 Brief asked until usable (1–8 questions) — the requester drives it, or declines.
- L2 Outline shape check — no person: bounded (3 attempts, `tries`).
- L3 Outline send-back — the requester drives it ("until it is approved"): unbounded.
- L4 Section review/fix — "after two rounds of fixes … accepted as it is": bounded by `fixes` (2 fix rounds, 3 reviews at most); invalid verdicts and unchanged drafts counted apart in `bounces` (code.md).
- L5 Final approval asked until the named sections are on the outline (and comments given).
- L6 Final changes → only the named sections redone → reassembled: the requester drives it, unbounded.

## People

- requester: Brief, ApproveOutline, FinalApproval (asking states).

## Cast

Roles: `requester` (person), `assistant` (agent: Outline, Frame; and the code steps of assembly), `writer` (agent, one per section), `reviewer` (agent, one per section), `engine`.

| State | Participants | Event → initiator |
| --- | --- | --- |
| Brief | requester | `briefed`, `unusable`, `abandoned` → requester |
| Outline | assistant | `outlined`, `redo`, `checkFailed` → assistant (checked by engine code); `failed`, `timedOut` → engine |
| ApproveOutline | requester, assistant | `approve`, `sendBack`, `unclear`, `abandoned` → requester |
| Sections | assistant, writer, reviewer | `written` → engine (join); `childFailed` → engine |
| Collect | assistant | `collected` → assistant (code) |
| Frame | assistant | `framed` → assistant; `failed`, `timedOut` → engine |
| Assemble | assistant | `assembled` → assistant (code) |
| FinalApproval | requester | `approved`, `changes`, `unusable`, `abandoned` → requester |
| Section/Draft | writer | `drafted`, `unchanged`, `checkFailed` → writer; `failed`, `timedOut` → engine |
| Section/Review | reviewer, writer | `accepted`, `fix`, `invalid`, `checkFailed` → reviewer; `failed`, `timedOut` → engine |
| Section/Publish | writer | `published` → engine (code) |
| Section/Abort | engine | `failed` → engine |

## Outside resources

None. The source names no repository, tracker or document: the subject, audience and questions come from the requester; the report is a file of the run (`report.md`). No fixtures.

## Goals

Root outcome facts → producing child:

- "`report.md` holds the title" → `Assemble` (from `plan.title`, produced by `Outline`, approved in `ApproveOutline`).
- "an introduction" → `Frame` (`intro.md`), placed by `Assemble`.
- "every section of the outline, in outline order, each accepted by its reviewer or after two rounds of fixes" → `Sections` (children `Section`: `Draft`, `Review`, `Publish`), joined by `Collect`.
- "a conclusion" → `Frame` (`conclusion.md`).
- "an appendix listing the reviewer's remaining notes, when any" → `Section/Review` (keptNotes) → `Publish` → `Collect` (`reviewNotes`) → `Assemble`.
- "the requester approved it" → `FinalApproval` (`status: approved`).
- "or the requester cancelled (status names where)" → `Brief`, `ApproveOutline`, `FinalApproval` declines.
- "changes the requester asked for are in the named sections only" → `FinalApproval` (`redo`, `changeNotes`) → `Sections` (respawns only `redo`) → `Section/Draft` (`changes`, `previous`).

Actions the source assigns:

- requester gives the brief → `Brief` (requester).
- assistant proposes and revises the outline → `Outline` (assistant).
- requester approves / sends back the outline → `ApproveOutline` (requester).
- each writer drafts and revises its section → `Section/Draft` (writer).
- each reviewer checks against bullets and audience, accepts or lists fixes → `Section/Review` (reviewer).
- sections joined in order under the title → `Collect` + `Assemble` (assistant, code).
- assistant writes introduction and conclusion → `Frame` (assistant).
- remaining notes listed in an appendix → `Assemble` (assistant, code).
- requester approves or asks for changes → `FinalApproval` (requester).
