# MAPPING — Writing a technical report → `Report` + `Section`

Library: `processes/Report` (root) and `processes/Section` (child, one per section, spawned by `Report/Sections`).

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 1 | "The requester gives the subject, the audience, and up to eight questions the report must answer." | `Report/Brief` (form `brief`) | person's step; asked until given (1–8 questions) |
| 1a | "up to eight questions" | `Brief` trigger: 1–8 non-empty lines, else `unusable` → `Brief` | (engine) check the source implies; a loop |
| 2 | "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)." | `Report/Outline` | agent work (variable `outline`) |
| 2a | "one section per question", "two or three bullet points" | `Outline` trigger: sections = questions, 2–3 bullets each, else `malformed` → `Outline` (≤3 tries, then `failed`) | (engine) check on the agent's output; a bounded loop |
| 3 | "The requester approves the outline or sends it back with comments" | `Report/ApproveOutline` (form `outlineReview`: decision approve / sendBack + comments) | person's decision with text |
| 3a | "the assistant revises it until it is approved" | `["ApproveOutline","sendBack","Outline"]`, comments as reason | loop driven by a person (unbounded) |
| 3b | "sends it back with comments" (a send-back with no comment) | `unclear` → `ApproveOutline` | asked until given (loop) |
| 4 | "Every section is written at the same time, each by its own writer (an AI agent)." | `Report/Sections` spawns one `Section` per outline section; join on `job:*` | per-item work (fan-out / fan-in) |
| 5 | "A section is first drafted" | `Section/Write` | agent work (`section.md`) |
| 5a | (engine) the section starts with its heading, so assembly can join it | `Write` trigger: first line `## <heading>`, else `malformed` → `Write` (≤3 tries, then `failed`) | (engine) check on the agent's output |
| 6 | "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `Section/Review` (variables `verdict`, `notes`) | agent work + decision |
| 6a | (engine) verdict is `accept`, or `fix` with notes | `Review` trigger: else `unclear` → `Review` (≤3 tries, then `failed`) | (engine) check on the agent's output |
| 7 | "and the writer revises" | `["Review","fix","Write"]`, notes as reason | loop with no person (bounded by the source) |
| 8 | "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it." | `Review` trigger: third `fix` → `acceptWithNotes` (`remainingNotes`) | bound of the loop |
| 9 | (engine) a section's result reaches the parent | `Section/Publish` writes `shared/sections/<n>.md` and `<n>.json` (notes) | code (engine) |
| 10 | "When every section is accepted" | `Sections` trigger (join: every key of this round `done` with event `published`) | (engine) join |
| 11 | "the sections are joined in outline order under the title" | `Report/Collect` (handler: `sections.md` in outline order, `reviewNotes`) and `Report/Compose` (handler: `report.md`) | code |
| 12 | "with an introduction and a conclusion written by the assistant" | `Report/Frame` (`intro.md`, `conclusion.md`) | agent work |
| 13 | "Remaining reviewer notes are listed in an appendix." | `Compose`: `## Appendix: reviewer notes` in `report.md` (one entry per section with notes) | code |
| 14 | "The requester approves the report or asks for changes to named sections" | `Report/FinalApproval` (form `final`: decision approve / changes + sections + comments) | person's decision with text |
| 14a | "asks for changes to named sections" with no section named, or a number outside the outline | `unclear` → `FinalApproval` | asked until given (loop) |
| 15 | "only those sections go through step 3 again before the report is assembled again" | `["FinalApproval","changes","Sections"]`; `Sections` spawns only the named sections (`redo`), with the old text and the change request | loop driven by a person (unbounded) |
| 16 | "The report ends approved" | end `approved` | end |
| 17 | "or abandoned when the requester cancels at the outline or at the final approval" | declined `outlineReview` / `final` → end `abandoned` (`abandonedAt`) | end |
| 18 | "A requester asks for a technical report on a subject." | the run's start; the requester is the role of `brief`, `outlineReview`, `final` | person |

People: the **requester** (forms `brief`, `outlineReview`, `final`, addressee role `requester`). The writers, reviewers and the assistant are agents.

Outside resources: none (no repository, tracker or file outside the run). No fixtures.

## Ends

| End (root event) | Required by the source | Routes in | Checked on every route |
| --- | --- | --- | --- |
| `approved` | the report: title, introduction, every section in outline order, conclusion, appendix with remaining reviewer notes; approved by the requester | `FinalApproval` approve | `report.md` holds `# <title>`, `## Introduction`, each `## <heading>` in order, `## Conclusion`; `## Appendix` when notes remain; `finalDecision = "approve"` |
| `abandoned` | the requester cancelled | decline of `outlineReview` (`abandonedAt: "outline"`), decline of `final` (`abandonedAt: "final"`), decline of `brief` (`abandonedAt: "brief"`, not named by the source: see RESULT.md) | `abandonedAt` |
| `failed` | (engine) not in the source | `Outline` (agent failed, or malformed 3 times), `Frame` (agent failed), `Sections` (a child ended other than `published`, e.g. `timedOut`) | `failed` path through `Outline` |
| `childFailed` | (engine) | `Sections` (a section failed) | untested: no honest input makes a section fail (RESULT.md) |
| `timedOut` | (engine) | `Outline`, `Frame` (leaf timeout 20m) | untested (RESULT.md) |

## Loops

| Loop | Driven by | Bound |
| --- | --- | --- |
| `Brief` → `Brief` (`unusable`: 0 or more than 8 questions) | requester | none (asked until given) |
| `Outline` → `Outline` (`malformed`) | agent check | 3 tries, then `failed` |
| `ApproveOutline` → `Outline` (`sendBack`) | requester | none |
| `ApproveOutline` → `ApproveOutline` (`unclear`: send-back with no comment) | requester | none |
| `Section/Write` → `Write` (`malformed`) | agent check | 3 tries, then `failed` |
| `Section/Review` → `Write` (`fix`) | reviewer agent | 2 rounds of fixes (source), then `acceptWithNotes` |
| `Section/Review` → `Review` (`unclear`) | agent check | 3 tries, then `failed` |
| `FinalApproval` → `Sections` (`changes`) | requester | none |
| `FinalApproval` → `FinalApproval` (`unclear`) | requester | none |

## Out of scope

- Nothing after the report ends (publishing or sending the report is not in the source).

## Goals

Root `Report` outcome: "report.md holds the approved report: the title, an introduction, one section per question in outline order, a conclusion and an appendix of remaining reviewer notes; or the run ended abandoned".

- the brief (subject, audience, 1–8 questions) → `Brief`
- the title and one heading with 2–3 bullets per question → `Outline`
- the outline is the one the requester approved → `ApproveOutline`
- one accepted section per heading, with remaining notes → `Sections` (→ `Section/Write`, `Section/Review`, `Section/Publish`)
- sections in outline order, remaining notes gathered → `Collect`
- an introduction and a conclusion → `Frame`
- title + intro + sections + conclusion + appendix in `report.md` → `Compose`
- approved, or changes to named sections redone → `FinalApproval`
- abandoned when cancelled → declines of `outlineReview`, `final` (and `brief`)

Child `Section` outcome: "shared/sections/<n>.md holds the accepted section, and shared/sections/<n>.json its remaining reviewer notes".

- a draft starting with its heading, covering its bullets for the audience → `Write`
- accepted, or a list of fixes, at most two rounds, then accepted with notes → `Review`
- text and notes in the run's shared data → `Publish`
