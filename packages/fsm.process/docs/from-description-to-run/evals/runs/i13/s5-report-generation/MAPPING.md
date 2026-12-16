# MAPPING — Writing a technical report → `Report` (+ child `Section`)

Source: `evals/scenarios/s5-report-generation/source.md`. Library: `processes/Report` (root), `processes/Section` (one child per section, spawned by `Report/Write`).

## Stages

| # | Source (quoted) | State | Kind | Notes |
| --- | --- | --- | --- | --- |
| 0 | "A requester asks for a technical report on a subject." | `Report` (root) | process | The requester is the person answering every root form (role `requester`). |
| 1 | "The requester gives the subject, the audience, and up to eight questions the report must answer." | `Report/Brief` | a person's step (form `brief`) | `questions` is a text field, one question per line (a schema takes no arrays: chart.md). Trigger splits it; 0 or more than 8 questions → `unusable`, asked again with a note (loop L1). |
| 2a | "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)." | `Report/Outline` | agent work | One agent state; its checklist: a title, one section per question in the brief's order, each a heading and 2–3 bullets. Returns variable `outline`; the trigger parses and checks it, assigns `plan` (A2). |
| 2b | "The requester approves the outline or sends it back with comments" | `Report/ApproveOutline` | a person's step (form `outlineReview`, `decision` approve / sendBack + `comments`) | The handler writes `outline.md` from `plan` and shows it. |
| 2c | "the assistant revises it until it is approved." | `ApproveOutline --sendBack--> Outline` | loop L2 (person-driven, unbounded) | The comments are kept in `outlineComments` (input of Outline) and are the send-back reason. A send-back without comments is asked again (loop L3: asked until given). |
| 3a | "Every section is written at the same time, each by its own writer (an AI agent)." | `Report/Write` spawns one `Section` per section | per-item work (fan-out / fan-in) | Keys `section-<n>-r<round>`; join on `job:*` for this round's keys (`pending`). |
| 3b | "A section is first drafted" | `Section/Draft` | agent work | Writes `section.md` (the section's body, no heading of its own). |
| 3c | "then checked by a reviewer (another AI agent) against its bullet points and the audience" | `Section/Review` | agent work | Returns `verdict` (`accept` / `fix`) and `notes` (what to fix, one per line). |
| 3d | "the reviewer either accepts it or lists what to fix, and the writer revises." | `Review --fix--> Draft` (reason = notes) | loop L4 (agent review, bounded) | `fix` requires non-empty `notes` ("lists what to fix"). |
| 3e | "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it." | `Section/Review` trigger at the bound → `accepted`, `keptNotes`; `Section/Publish` shares `sections/<n>.md` and `sections/<n>.json` (heading, notes) | bound of L4 | Reading: two `fix` rounds = at most 3 drafts and 3 reviews; a third `fix` verdict is turned into `accepted` with its notes kept. The bound sends the success event, never `checkFailed` (patterns.md). |
| 4a | "When every section is accepted" | `Report/Write` trigger (join) | join (engine) | Waits until all this round's jobs are `done`. |
| 4b | "the sections are joined in outline order under the title" | `Report/Collect` (code) + `Report/Assemble` (code) | code | Collect reads the shared sections in outline order into `body.md` and the notes into `reviewNotes`; Assemble writes `report.md`. |
| 4c | "with an introduction and a conclusion written by the assistant" | `Report/Frame` | agent work | Writes `intro.md` and `conclusion.md` from the brief, the plan and `body.md`. |
| 4d | "Remaining reviewer notes are listed in an appendix." | `Report/Assemble` | code | `## Appendix: reviewer notes` with one sub-list per section that kept notes; no appendix when none did. |
| 5a | "The requester approves the report or asks for changes to named sections" | `Report/FinalApproval` (form `finalReview`: `decision` approve / changes, `sections` comma-separated numbers, `changes` text) | a person's step | Shows `report.md`. Sections not in the outline, or `changes` without sections or text → asked again with a note (loop L5, asked until given). |
| 5b | "only those sections go through step 3 again before the report is assembled again." | `FinalApproval --changes--> Write` (spawns only the named sections, round +1, with `changes` and `previous`) → Collect → Frame → Assemble → FinalApproval | loop L6 (person-driven, unbounded) | A redone child is a new `Section` instance: its review rounds start again (step 3 "again"). Unchanged sections keep their shared text and notes. Frame runs again (the intro/conclusion may need to follow the changed sections: "assembled again"). |
| E1 | "The report ends approved" | root end `approved` | end | Required: `report.md` holds the title, an introduction, every section in outline order, a conclusion, and the appendix when notes remain. Only route in: FinalApproval `approved`. |
| E2 | "or abandoned when the requester cancels at the outline or at the final approval." | root end `abandoned` | end | Routes in: decline of `outlineReview` (`abandonedAt: "outline"`), decline of `finalReview` (`abandonedAt: "final"`), decline of `brief` (`abandonedAt: "brief"`, see below). Nothing outside is done on it. |

## Sentences moved or left out

- "The requester gives …" (1): no outside resource; the brief is a form, not a start parameter (the requester is in the run).
- "(an AI agent)" / "(another AI agent)": writer and reviewer are two agent states of the child, not two processes.
- "at the same time": the engine runs the spawned children concurrently; no extra state.
- What happens with the report after approval (publishing, sending): not in the source; out of scope.

## Lists of required contents

| Content | Carried by | Written by |
| --- | --- | --- |
| brief: subject | `brief.subject` | Brief trigger |
| brief: audience | `brief.audience` | Brief trigger |
| brief: up to eight questions | `brief.questions` (array, 1–8) | Brief trigger |
| outline: a title | `plan.title` | Outline (agent), checked by its trigger |
| outline: one section per question | `plan.sections` (same count and order as `brief.questions`) | Outline |
| section: a heading | `plan.sections[i].heading` | Outline |
| section: two or three bullet points | `plan.sections[i].bullets` (2–3) | Outline |
| report: sections in outline order | `body.md` | Collect (code) |
| report: under the title | `report.md` first line `# <title>` | Assemble (code) |
| report: an introduction | `intro.md` → `## Introduction` | Frame (agent) → Assemble |
| report: a conclusion | `conclusion.md` → `## Conclusion` | Frame → Assemble |
| report: remaining reviewer notes in an appendix | `reviewNotes` → `## Appendix: reviewer notes` | Section/Review (`keptNotes`) → Section/Publish (`sections/<n>.json`) → Collect → Assemble |

## "Done when" checks

| Done when | Applies to | Trigger checking it |
| --- | --- | --- |
| the brief has 1–8 questions | brief | `Report/Brief` (`unusable` otherwise) |
| the outline has a title, one section per question, each with a heading and 2–3 bullets | outline | `Report/Outline` (`revise`, bounded: `checkFailed` on the 3rd failure) |
| the outline is approved | outline | `Report/ApproveOutline` (`approve`) |
| a section is accepted (by the reviewer, or after two fix rounds) | each section | `Section/Review` (`accepted`) |
| a revision changed the section | each fix round | `Section/Draft` (`unchanged` back to Draft, counted in the same two-round bound) |
| every section is accepted | the round's sections | `Report/Write` (join on `job:*`) |
| the introduction and conclusion are written | report | `Report/Frame` (`framed`: both files non-empty) |
| the report is approved | report | `Report/FinalApproval` (`approved`) |

## Otherwise / if not

- Outline not approved → "sends it back with comments" → Outline (L2); no comments → asked again (L3).
- Reviewer does not accept → "lists what to fix" → Draft (L4); after two rounds → accepted with notes.
- A reviewer verdict outside accept/fix, or `fix` with no notes (engine) → back to Review with the allowed values as the reason, counted in the same two-round bound; at the bound accepted with the notes as given.
- Report not approved → changes to named sections (L6), or cancel (decline) → `abandoned`.
- The outline check failing three times (engine, patterns.md "a loop with no person in it") → `checkFailed`, the root's end (the source gives no end for it).
- An agent failing (`failed`) or timing out (`timedOut`) at the root (Outline, Frame) → the root ends on it. In a child (Draft, Review): `failed` ends the child failed; `timedOut` goes to `Section/TimedOut`, which returns `failed` (rule 5). Write routes `childFailed` → the root ends `childFailed` (the source names no end for a writer that cannot write).

## Ends

| End | Required by the source | Routes in | Checked on paths |
| --- | --- | --- | --- |
| `approved` | the requester approved the assembled report | FinalApproval `approved` | happy, outline-loop, section-bound, final-changes, outline-check-once, section-checks |
| `abandoned` | the requester cancelled at the outline / final approval | ApproveOutline decline, FinalApproval decline, Brief decline | cancel-outline, cancel-final, cancel-brief |
| `checkFailed` (engine) | — | Outline check failed 3 times | outline-check-bound |
| `failed` (engine) | — | Outline / Frame agent failed or timed out | outline-failed |
| `childFailed` (engine) | — | a Section child failed | section-failed |

## Loops

| Loop | Driven by | Bound |
| --- | --- | --- |
| L1 Brief unusable → Brief | person (asked until given) | none (person may decline) |
| L2 ApproveOutline sendBack → Outline | person | none ("until it is approved") |
| L3 ApproveOutline unclear → ApproveOutline | person (asked until given) | none |
| L4 Review fix → Draft (+ Draft unchanged → Draft, Review unclear → Review) | agents | two fix rounds, then accepted with notes (source) |
| L5 FinalApproval unclear → FinalApproval | person (asked until given) | none |
| L6 FinalApproval changes → Write → … → FinalApproval | person | none |
| Outline revise → Outline (engine) | agent + check | 3 attempts, then `checkFailed` |

## People

- **requester**: Brief, ApproveOutline, FinalApproval (all forms of the root, role `requester`).
- **assistant**: agent states Outline and Frame.
- **writer** / **reviewer**: agent states `Section/Draft` and `Section/Review`.

## Outside resources

None: the source names no repository, tracker or document. The brief comes from the requester's form; the report is the output file `report.md`.

## Declines

- `brief` declined → `abandoned` (`abandonedAt: "brief"`): the source names cancelling only at the outline or final approval; patterns.md "Declines": a declined form goes to the source's non-success end, with a variable saying so.
- `outlineReview` declined → `abandoned` (`abandonedAt: "outline"`).
- `finalReview` declined → `abandoned` (`abandonedAt: "final"`).

## Goals

Root `Report` outcome: "report.md holds the title, an introduction, every outlined section in outline order, a conclusion and an appendix of remaining reviewer notes when any remain, and the requester approved it; or the requester cancelled (abandonedAt says where)."

- report.md holds the title → `Outline` (title) + `Assemble` (writes it).
- an introduction, a conclusion → `Frame`.
- every outlined section in outline order → `Outline` (order), `Write`/`Section` (texts), `Collect` (order).
- appendix of remaining notes → `Section/Review` + `Section/Publish` (notes), `Collect`, `Assemble`.
- the requester approved it → `FinalApproval`.
- the requester cancelled → `ApproveOutline`, `FinalApproval` (declines), `Brief` (decline).
- the brief (subject, audience, questions) every step reads → `Brief`.
- the outline approved before writing → `ApproveOutline`.

`Section` outcome: "shared sections/<slot>.md holds the accepted section text and sections/<slot>.json its heading and the reviewer's remaining notes (empty when the reviewer accepted it)."

- section text → `Draft`; accepted → `Review`; shared with its notes → `Publish`. `TimedOut` serves the engine rule (rule 5), no fact.
