# MAPPING — Writing a technical report

Processes: **ReportGeneration** (root) and **Section** (child, one per outline section, spawned by `ReportGeneration/Sections/WriteSections`).

## Stages

| # | Source (quoted) | State | Kind |
|---|---|---|---|
| 0 | "A requester asks for a technical report on a subject." | `ReportGeneration` (root) | process |
| 1 | "The requester gives the subject, the audience, and up to eight questions the report must answer." | `Brief` | person's step (`questions` form) |
| 2a | "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)." | `Outline/ProposeOutline` | agent work |
| 2b | "The requester approves the outline or sends it back with comments" | `Outline/ReviewOutline` | decision by a person (`approval`) |
| 2c | "the assistant revises it until it is approved" | `ReviewOutline --outlineReturned--> ProposeOutline` (reason = comment) | loop |
| 3a | "Every section is written at the same time, each by its own writer (an AI agent)." | `Sections/WriteSections` (spawns one `Section` per section) | sub-process per item (parallel) |
| 3b | "A section is first drafted" | `Section/DraftSection` | agent work |
| 3c | "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `Section/ReviewSection` | agent work + decision from data (`verdict`) |
| 3d | "and the writer revises." | `Section/ReviseSection` | agent work (loop back to `ReviewSection`) |
| 3e | "After two rounds of fixes the section is accepted as it is" | `Section/CountRounds` (code, `state:visit`) | decision from data (loop limit) |
| 3f | "with the reviewer's remaining notes kept beside it." | `Section/KeepSection` (code: copies section + notes to shared data) | code |
| 4a | "When every section is accepted" | `Sections/WriteSections` trigger (waits for every child) | wait (fan-in) |
| 4b | "the sections are joined in outline order under the title" | `Assemble/GatherSections` (code) + `Assemble/JoinReport` (code) | code |
| 4c | "with an introduction and a conclusion written by the assistant" | `Assemble/WriteFrame` | agent work |
| 4d | "Remaining reviewer notes are listed in an appendix." | `Assemble/JoinReport` (code) | code |
| 5a | "The requester approves the report or asks for changes to named sections" | `FinalApproval` | decision by a person (`questions`: decision + sections + comments) |
| 5b | "only those sections go through step 3 again before the report is assembled again." | `FinalApproval --changesRequested--> Sections` (WriteSections spawns only the named sections, new round keys) | loop |
| 6 | "The report ends approved" | `FinalApproval --approved--> ""` | end |
| 7 | "or abandoned when the requester cancels at the outline or at the final approval." | `ReviewOutline` declined → `abandoned`; `FinalApproval` declined → `abandoned` | end (×2 places) |

## Ends

- `approved` — the requester approves the final report (root ends with event `approved`).
- `abandoned` — the requester cancels (declines the form) at the outline review **or** at the final approval (root ends with event `abandoned`).

## Loops

- **Outline sent back**: `ReviewOutline --outlineReturned--> ProposeOutline`, the comment passed as `facts.reason`. Exit: the requester approves or cancels (person's choice; no count limit in the source).
- **Section fixes** (inside `Section`): `ReviewSection --needsFixes--> CountRounds --revise--> ReviseSection --revised--> ReviewSection`. Exit: reviewer accepts, or `CountRounds` sends `roundsExhausted` on the third "needs fixes" (after two rounds of fixes), keeping the notes.
- **Changes to named sections**: `FinalApproval --changesRequested--> Sections --sectionsWritten--> Assemble --assembled--> FinalApproval`. Exit: the requester approves or cancels.

## Decisions taken where the source is silent / ambiguous

1. "two rounds of fixes": counted as two revisions, each re-reviewed; a third "needs fixes" verdict accepts the section as it is with the reviewer's notes from that last review.
2. "cancels": modelled as declining the open form (outline review / final approval), not as a separate button.
3. "up to eight questions": forms only take flat scalar fields, so the brief has `question1` (required) … `question8` (optional).
4. "named sections": the requester gives section numbers (comma separated, 1-based, outline order) and one comment; that comment goes to every reworked section's writer.
5. A reworked section starts again from a fresh draft (with the requester's comment) and gets two new rounds of fixes.
6. Failure of an agent or a child is not covered by the source: `failed` / `childFailed` are not routed (the run then stops waiting) — not modelled.
7. A section accepted on a later round replaces its earlier notes (an empty note when accepted cleanly).
8. "changes to named sections" with no valid section number: every section is reworked (rather than leaving the run waiting).

## Goals of composite states (step 3)

### ReportGeneration (root) — outcome: "The requester approved report.md, or abandoned the report."
| Fact of the outcome | Produced by |
|---|---|
| report.md exists | `Assemble` (via `JoinReport`) |
| the requester approved it | `FinalApproval` (`approved`) |
| or abandoned | `Outline/ReviewOutline` (`abandoned`) or `FinalApproval` (`abandoned`) |

| Child | Serves |
|---|---|
| `Brief` | gives subject/audience/questions that every later fact depends on (input of `Outline`) |
| `Outline` | the structure of report.md (title, sections) and the first `abandoned` exit |
| `Sections` | the sections' text inside report.md |
| `Assemble` | report.md exists |
| `FinalApproval` | approved / abandoned |

### Outline — outcome: "The requester approved an outline with a title and one section per question, or cancelled."
| Fact | Produced by |
|---|---|
| an outline with a title and one section per question | `ProposeOutline` (its trigger checks the count and 2-3 bullets) |
| approved / cancelled | `ReviewOutline` |
Every child serves a fact: ProposeOutline → the outline; ReviewOutline → approved/cancelled.

### Assemble — outcome: "report.md holds the title, an introduction, the sections in outline order, a conclusion and an appendix of remaining reviewer notes."
| Fact | Produced by |
|---|---|
| sections in outline order | `GatherSections` (body.md) |
| appendix of remaining notes | `GatherSections` (appendix.md) |
| introduction, conclusion | `WriteFrame` |
| title + everything joined in report.md | `JoinReport` |
Every child serves a fact.

### Section (child process) — outcome: "The section's text and the reviewer's remaining notes are in the run's shared data…"
| Fact | Produced by |
|---|---|
| the section's text (accepted, or after two rounds of fixes) | `DraftSection`, `ReviewSection`, `ReviseSection`, `CountRounds` (limit) |
| the remaining notes | `ReviewSection` (notes.md) |
| both in shared data | `KeepSection` |
Every child serves a fact. Leaf `Sections` (parent) produces its outcome fact "every section of this round is accepted" by waiting on every child it spawned this round.

No fact without a producer, no child without a fact: no chart change needed.
