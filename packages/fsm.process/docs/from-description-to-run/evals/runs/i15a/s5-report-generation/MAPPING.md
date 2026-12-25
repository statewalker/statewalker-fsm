# MAPPING — "Writing a technical report" → `Report` (+ child `Section`)

Source: `evals/scenarios/s5-report-generation/source.md`.

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 0 | "A requester asks for a technical report on a subject." | `Report` (root) | process; the request is the Brief form (no start parameter: the brief carries everything) |
| 1 | "The requester gives the subject, the audience, and up to eight questions the report must answer." | `Report/Brief` | a person's step (form `brief`, requester) |
| 1a | "up to eight questions" | `Brief` trigger, `unusable` → `Brief` | (engine) check; asked-until-given loop |
| 2 | "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points …)" | `Report/Outline` | agent work (assistant); checklist: title, one section per question in order, heading, 2–3 bullets |
| 2a | "The requester approves the outline or sends it back with comments" | `Report/OutlineReview` | a person's step (form `outlineReview`, requester): `outlineApproved` / `sendBack` |
| 2b | "the assistant revises it until it is approved" | `OutlineReview` → `sendBack` → `Outline` (reason = comments) | loop a person drives (unbounded) |
| 3 | "Every section is written at the same time, each by its own writer (an AI agent)." | `Report/Sections` spawning `Section` per section | per-item work, in parallel (fan-out, fan-in) |
| 3a | "A section is first drafted" | `Section/Draft` | agent work (writer) |
| 3b | "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `Section/Review` | agent work (reviewer): `accepted` / `fix` |
| 3c | "and the writer revises." | `Review` → `fix` → `Draft` (reason = the reviewer's notes) | agent loop, bounded |
| 3d | "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it." | `Review` trigger: third review's `fix` → `accepted` with `finalNotes`; `Section/Publish` writes `shared/sections/<n>.md` + `shared/notes/<n>.json` | bound (agent review that gives up); code |
| 4 | "When every section is accepted" | `Sections` trigger (join over this round's `job:*`) | (engine) join |
| 4a | "the sections are joined in outline order under the title" | `Report/Gather` (body.md, notes.md from shared data) then `Report/Assemble` (report.md) | code |
| 4b | "with an introduction and a conclusion written by the assistant" | `Report/Frame` | agent work (assistant): intro.md, conclusion.md |
| 4c | "Remaining reviewer notes are listed in an appendix." | `Gather` writes notes.md; `Assemble` puts it under `## Appendix: remaining reviewer notes` | code |
| 5 | "The requester approves the report or asks for changes to named sections" | `Report/FinalApproval` | a person's step (form `finalReview`, requester): `approved` / `changes` |
| 5a | "only those sections go through step 3 again" | `FinalApproval` → `changes` → `Sections` (spawns only `redo` sections, `-r<visit>` keys, with `change` and `previous`) | loop a person drives |
| 5b | "before the report is assembled again." | `Sections` → `Gather` → `Frame` → `Assemble` → `FinalApproval` again | same chain |
| E | "The report ends approved, or abandoned when the requester cancels at the outline or at the final approval." | root ends `approved`, `abandoned` | ends |

## Moved or left out

| Sentence | Where / why |
| --- | --- |
| "A requester asks for a technical report on a subject." | no state of its own: the request is the start of the run; the subject comes with the brief. |
| "each with a heading and two or three bullet points of what it will say" | the outline's check (Outline trigger): 2–3 non-blank bullets per section. |
| "joined in outline order under the title" | order = the outline's `sections` order (question order); `Assemble` writes `# <title>` then the sections. |
| "written by the assistant" (introduction, conclusion) | `Frame` is the assistant's agent work; the joining itself is code (`Gather`, `Assemble`): exact order and headings the source fixes. |
| "with the reviewer's remaining notes kept beside it" | `shared/notes/<n>.json` beside `shared/sections/<n>.md`. |

## Required contents → carrier

| Item | Carried by | Writer |
| --- | --- | --- |
| subject | `brief.subject` | Brief trigger (requester's form) |
| audience | `brief.audience` → Section param `audience` | Brief trigger |
| questions (1–8) | `brief.questions` (list, split from one-per-line text) | Brief trigger |
| outline title | `outlinePlan.title` | Outline agent (`outline` variable), parsed by Outline trigger |
| one section per question | `outlinePlan.sections[i].question = i+1` | Outline agent |
| section heading | `outlinePlan.sections[i].heading` → Section param `heading` | Outline agent |
| 2–3 bullets | `outlinePlan.sections[i].bullets` → Section param `bullets` | Outline agent |
| section text | `section.md` → `shared/sections/<n>.md` → `body.md` | Draft (writer) / Publish / Gather |
| remaining notes | `finalNotes` → `shared/notes/<n>.json` → `notes.md` | Review trigger / Publish / Gather |
| introduction | `intro.md` | Frame (assistant) |
| conclusion | `conclusion.md` | Frame (assistant) |
| appendix | `report.md` `## Appendix: remaining reviewer notes` | Assemble |
| named sections to change | `redo` (numbers), `changeRequest` | FinalApproval trigger |

## Done when (per kind of item) → checking trigger

| Item | Done when | Trigger |
| --- | --- | --- |
| brief | subject, audience non-blank; 1–8 questions | `Brief` |
| outline | title; one section per question in order; heading; 2–3 bullets | `Outline` (bounded `recheck`) |
| outline (person) | requester approves | `OutlineReview` |
| section draft | `section.md` non-blank, no `#`/`##` heading line (it is embedded under `## <heading>`), changed after a fix request | `Draft` (bounded `recheck`) |
| section review | verdict `accept` or `fix` (with notes) | `Review` (bounded `recheck`) |
| section | accepted (clean, or at the bound with notes) and published to shared data | `Review`, `Publish` |
| all sections | every spawned key of this round is `done` | `Sections` |
| intro/conclusion | both non-blank, no `#`/`##` heading line | `Frame` (bounded `recheck`) |
| report | report.md assembled | `Assemble` |
| report (person) | requester approves | `FinalApproval` |

## Otherwise / if not

| Sentence | Route |
| --- | --- |
| "or sends it back with comments" | `OutlineReview:sendBack` → `Outline`, reason = comments; no comments → `unclear` (re-ask) |
| "or lists what to fix" | `Review:fix` → `Draft`, reason = notes |
| "After two rounds of fixes … accepted as it is" | `Review` at `fixes = 2`: `accepted` (notes kept) |
| "or asks for changes to named sections" | `FinalApproval:changes` → `Sections`; no valid section named or no comments → `unclear` (re-ask) |
| "abandoned when the requester cancels at the outline or at the final approval" | decline of `outlineReview` / `finalReview` → `abandoned` |
| (not in source) a decline of the brief | `abandoned` (the source's non-success end; `cancelledAt: "brief"`) (note) |
| (not in source) a check failing three times in a loop with no person | `checkFailed` (root end) for Outline / Frame; in a Section → `Broken` → `failed` → parent `childFailed` (note) |
| (not in source) a Section child failing | `Sections:childFailed` → `Incomplete` → `abandoned` with `missing` (patterns.md fan-out 6) (note, FRICTION) |

## Ends

| End | Source requires | Routes in |
| --- | --- | --- |
| `approved` | the requester approved the assembled report (title, intro, sections in outline order, conclusion, appendix) | `FinalApproval:approved` |
| `abandoned` | the requester cancelled at the outline or the final approval | `OutlineReview` decline, `FinalApproval` decline, `Brief` decline (added), `Incomplete` (added: a section could not be written) |
| `checkFailed` | (engine-side, added) the assistant's output failed its check three times | `Outline`, `Frame` |
| `failed` / `timedOut` | (engine) an agent of the root failed / ran out of time | `Outline`, `Frame` |

## Loops

| Loop | Bound |
| --- | --- |
| Brief unusable → Brief | none (a person) |
| OutlineReview `sendBack` → Outline | none ("until it is approved") |
| OutlineReview `unclear` → OutlineReview | none (a person) |
| Outline `recheck` → Outline | 3 tries → `checkFailed` |
| Section Review `fix` → Draft | 2 fix rounds, then accepted with notes |
| Section Draft `recheck` / Review `recheck` | 3 tries (`bounces`) → `checkFailed` → `Broken` |
| Frame `recheck` → Frame | 3 tries → `checkFailed` |
| FinalApproval `changes` → Sections → … → FinalApproval | none (a person) |
| FinalApproval `unclear` → FinalApproval | none (a person) |

## Cast

| Role | Kind | States | Sends |
| --- | --- | --- | --- |
| `requester` | person | Brief, OutlineReview, FinalApproval | `briefed`, `unusable` (check of the answer), `sendBack`, `outlineApproved`, `approved`, `changes`, `abandoned` (decline) |
| `assistant` | AI agent | Outline, Frame (participates in OutlineReview's revise loop) | `outlined`, `framed` (output passed the check) |
| `writer` | AI agent (one per section) | Section/Draft | `drafted` |
| `reviewer` | AI agent (one per section) | Section/Review | `accepted`, `fix` |
| (check) | trigger | Outline, Draft, Review, Frame | `recheck`, `checkFailed` |
| (handler/code) | code | Sections (join), Gather, Assemble, Publish, Incomplete, Broken | `written`, `gathered`, `assembled`, `published`, `abandoned`, `failed` |

Per state participants: Brief {requester}; Outline {assistant}; OutlineReview {requester, assistant}; Sections {writer, reviewer}; Gather {code}; Frame {assistant}; Assemble {code}; FinalApproval {requester}.

## Outside resources

None. The source assumes no repository, tracker or URL: the subject is knowledge the agents bring. No fixtures.

## Goals

Root `Report` outcome: "report.md holds the title, an introduction, one section per question in outline order, a conclusion and an appendix of remaining reviewer notes, and the requester approved it; or the run was abandoned (cancelledAt names where the requester cancelled, or missing names the section that could not be written); or the assistant's output failed its check three times (checkFailed)."

- brief with 1–8 questions — `Brief` (requester)
- outline: title, one section per question, heading, 2–3 bullets — `Outline` (assistant), checked by its trigger
- outline approved by the requester — `OutlineReview` (requester)
- every section written, reviewed, accepted (clean or with notes after 2 fix rounds), in shared data — `Sections` → `Section` (writer `Draft`, reviewer `Review`, code `Publish`)
- body in outline order, notes list — `Gather` (code)
- introduction, conclusion — `Frame` (assistant)
- report.md with title, intro, sections, conclusion, appendix — `Assemble` (code)
- report approved by requester / changes to named sections redone — `FinalApproval` (requester), `Sections` (redo)
- abandoned with `cancelledAt` — `Brief`, `OutlineReview`, `FinalApproval` (requester declines)
- abandoned with `missing` — `Incomplete` (code)

Actions assigned by the source: "the assistant proposes" → Outline/assistant; "the assistant revises" → Outline/assistant; "each by its own writer" → Draft/writer; "checked by a reviewer" → Review/reviewer; "the writer revises" → Draft/writer; "joined" → Gather+Assemble/code (unassigned in the source: "the sections are joined") (assumed); "introduction and conclusion written by the assistant" → Frame/assistant; "requester approves / asks for changes" → FinalApproval/requester.
