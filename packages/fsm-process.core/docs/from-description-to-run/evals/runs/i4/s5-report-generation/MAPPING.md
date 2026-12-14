# MAPPING — Writing a technical report → `Report` (+ child `Section`)

Source: `evals/scenarios/s5-report-generation/source.md`.

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 1 | "The requester gives the subject, the audience, and up to eight questions the report must answer." | `Report/Brief` | a person's step (form `brief`; questions one per line); asked until 1–8 questions are given |
| 2a | "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points …)" | `Report/Outline/Propose` | agent work (writes `outline.md`, variable `outline`) |
| 2b | "The requester approves the outline or sends it back with comments" | `Report/Outline/Approve` | a person's step (form `outlineReview`: `decision` approve/revise + `comments`) |
| 2c | "the assistant revises it until it is approved" | `Approve —revise→ Propose` | loop (person-driven, unbounded) |
| 3a | "Every section is written at the same time, each by its own writer (an AI agent)." | `Report/Write` | per-item work: spawns one `Section` child per section, joins on `job:*` |
| 3b | "A section is first drafted" | `Section/Draft` | agent work (writer; `section.md`) |
| 3c | "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `Section/Check` | agent work (reviewer; `verdict`, `review.md`) + decision from data in its trigger |
| 3d | "and the writer revises." | `Check —fix→ Draft` | loop (agent-driven, bounded) |
| 3e | "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it." | `Check —limit→ Publish` | bound of the loop (trigger counts `fixes`) |
| 3f | (engine) the section is "accepted" — the parent must see the text: "a child gives its parent only how it ended" | `Section/Publish` | code: copies `section.md` and the notes into the run's shared data `sections/<slot>.md`, `notes/<slot>.md` |
| 4a | "When every section is accepted" | `Report/Write` trigger | the join (engine) |
| 4b | "the sections are joined in outline order under the title … Remaining reviewer notes are listed in an appendix." | `Report/Assemble/Gather` | code: `body.md` (sections in outline order), `appendix.md` |
| 4c | "with an introduction and a conclusion written by the assistant" | `Report/Assemble/Frame` | agent work (`intro.md`, `conclusion.md`) |
| 4d | (engine) the whole report as one file, serving 4b | `Report/Assemble/Join` | code: `report.md` = title + intro + body + conclusion + appendix |
| 5a | "The requester approves the report or asks for changes to named sections" | `Report/Final` | a person's step (form `final`: `decision` approve/changes, `sections`, `comments`) |
| 5b | "only those sections go through step 3 again before the report is assembled again." | `Final —changes→ Write` (redo only the named slots), then `Assemble` again | loop (person-driven) |
| 6 | "The report ends approved, or abandoned when the requester cancels at the outline or at the final approval." | root ends `approved` / `abandoned` | ends |

Order sentences: "in outline order" is the order of `Gather`, not a step.

## Ends

- `approved` — Final approved.
- `abandoned` — the requester declines the outline form or the final form (source). Also: the requester declines the brief form (source silent: every form can be declined; treated as the same cancel).
- `childFailed` — a section writer or reviewer fails (agent error, or `timedOut`): the section cannot be written, so the report cannot be assembled (source silent; common sense: stop, the requester gets nothing half-made).
- `failed` — the outline agent or the framing agent fails (source silent; same reason).

## Loops

1. Brief asked again while the questions are not 1–8 (`Brief —unusable→ Brief`, reason in the next form).
2. Outline sent back (`Approve —revise→ Propose`), unbounded (a person drives it); repeated with an unchanged comment too.
3. Section fix loop (`Check —fix→ Draft`), bounded: at most two fixes, then accepted with notes (`limit`).
4. Final changes (`Final —changes→ Write → Assemble → Final`), redoing only the named sections; repeated with unchanged data too.
5. Final asked again when the named sections do not exist (`Final —unusable→ Final`).

## Outside resources

None. The requester, the writers and the reviewer are a person and agents. Nothing is posted anywhere: the report is the output file `report.md` of the root instance.

## Decisions on ambiguities

- "After two rounds of fixes": the reviewer reviews after each fix; when the third review (after the second fix) still lists fixes, the section is accepted as it is and those notes are the "remaining notes". A section accepted earlier has no notes.
- "Up to eight questions": fewer than one or more than eight is unusable; the brief is asked again.
- Requested changes at the final approval reach the writer of a redone section as its input (`changes`), with its previous text (`previous`); the redone section goes through the full step 3 (draft, review, up to two fixes) again. Its notes replace the old ones.
- Named sections are given by number (`2, 3`) or by heading; anything else is unusable.

## Goals

`Report` outcome: "report.md holds the title, an introduction, every section in outline order, a conclusion and an appendix of remaining notes, and the requester approved it — or the requester cancelled."
- the brief (subject, audience, 1–8 questions) → `Brief`
- a title and one section per question, approved → `Outline` (`Propose`, `Approve`)
- every section written and accepted (or accepted with notes) → `Write` (children `Section`)
- report.md: title, intro, sections in order, conclusion, appendix → `Assemble` (`Gather`, `Frame`, `Join`)
- the requester approved, or cancelled → `Final` (and the declines of `Brief`, `Approve`)

`Outline` outcome: "An outline with a title and one section per question (heading, 2–3 bullets) is approved, or the requester cancelled."
- outline drafted → `Propose`; approved or cancelled → `Approve`.

`Assemble` outcome: "report.md holds the whole report."
- sections in order + appendix → `Gather`; intro and conclusion → `Frame`; one file → `Join`.

`Section` outcome: "The section is in the shared data, accepted, with the reviewer's remaining notes beside it when it was accepted after two fixes."
- the text → `Draft`; accepted / fixes listed / limit → `Check`; shared copy → `Publish`.
