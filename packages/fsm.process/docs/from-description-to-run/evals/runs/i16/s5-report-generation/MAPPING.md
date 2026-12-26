# MAPPING: Writing a technical report

Source: `evals/scenarios/s5-report-generation/source.md`. Processes: `Report` (root) and `Section` (one child per section).

## Stages

| source | state | kind |
| --- | --- | --- |
| "A requester asks for a technical report on a subject." | `Report` (root) | the process; its start |
| "The requester gives the subject, the audience, and up to eight questions the report must answer." | `Report/Brief` | a person's step, re-asked until 1 to 8 questions (`unusable`) |
| "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)." | `Report/Outline` | agent work (assistant), checked, bounded (`revise`, `checkFailed`) |
| "The requester approves the outline or sends it back with comments" | `Report/OutlineReview` | a person's choice with text (`outlineApproved`, `sendBack`) |
| "the assistant revises it until it is approved" | `OutlineReview` `sendBack` → `Outline` | loop driven by the requester, unbounded (the requester may cancel) |
| "Every section is written at the same time, each by its own writer (an AI agent)." | `Report/Sections`, child `Section` | per-item children at once, a join (`written`) |
| "A section is first drafted" | `Section/Draft` | agent work (writer), its format checked, bounded (`redraft`, `checkFailed`) |
| "then checked by a reviewer (another AI agent) against its bullet points and the audience" | `Section/Review` | agent work (reviewer); verdict checked (`invalid`, `checkFailed`) |
| "the reviewer either accepts it or lists what to fix, and the writer revises" | `Review` `accepted` / `fix` → `Draft` | loop, bounded by the source |
| "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it." | `Review` `acceptedAsIs` → `Section/Publish` | the bound: its own event, notes kept in `remainingNotes` |
| (engine) the child's result goes to the shared data | `Section/Publish` | code (`published`): `sections/<n>.md`, `notes/<n>.md` |
| (engine) a check at its bound in a child must fail the parent | `Section/Failed` | code (`failed` at once) |
| "When every section is accepted" | `Sections` join `written` | (engine) the join on this round's keys |
| "the sections are joined in outline order under the title" | `Report/Collect` | code: `body.md` from the shared sections, `reviewNotes` |
| "with an introduction and a conclusion written by the assistant" | `Report/Frame` | agent work (assistant), checked, bounded (`reframe`, `checkFailed`) |
| "Remaining reviewer notes are listed in an appendix." | `Report/Assemble` | code: `report.md` (`assembled`), appendix when any notes remain |
| "The requester approves the report or asks for changes to named sections" | `Report/FinalReview` | a person's choice with text (`approved`, `changes`, `unclear`) |
| "only those sections go through step 3 again before the report is assembled again" | `FinalReview` `changes` → `Sections` (only `redo`), then `Collect`, `Frame`, `Assemble`, `FinalReview` | loop driven by the requester, unbounded |

## Sentences moved, demands, required contents

| row | where |
| --- | --- |
| "up to eight questions" | `Brief` trigger: 1 to 8 non-empty lines, else `unusable` with a note (zero questions: nothing to answer) |
| outline contents: title | `Outline` prompt → `outline.title`; checked by `Outline` trigger; carried to `Collect` (`# <title>` in `body.md`) and `Assemble` |
| outline contents: one section per question | `Outline` trigger: `sections.length` = number of questions, each with `question` index in order |
| outline contents: heading per section | `Outline` trigger: non-empty `heading`; passed to each `Section` child as `heading` |
| outline contents: two or three bullets per section | `Outline` trigger: 2 ≤ bullets ≤ 3; passed to the child as `bullets` |
| reviewer checks "against its bullet points and the audience" | `Section/Review` prompt (inputs `bullets`, `audience`, `section.md`) |
| "the writer revises" with the reviewer's list | `Review` `fix` facts.reason = notes → `Draft`'s `## How the previous visit ended` |
| remaining notes "kept beside it" | `Review` assigns `remainingNotes`; `Publish` writes shared `notes/<n>.md` beside `sections/<n>.md` |
| "joined in outline order" | `Collect` handler iterates `outlinePlan.sections` in order |
| introduction, conclusion "written by the assistant" | `Frame` writes `introduction.md`, `conclusion.md`; `Assemble` puts them first and last |
| appendix of remaining notes | `Assemble`: `## Appendix: reviewer notes`, one `### <heading>` per section with notes; left out when none remain |
| "asks for changes to named sections" | `FinalReview` form: `sections` (numbers or headings, comma separated) + `comments`; names not in the outline → `unclear` re-ask with a note |
| comments of the requester on the outline | `OutlineReview` assigns `outlineComments`; input of `Outline`, also the `sendBack` reason |
| change comments on the report | `FinalReview` assigns `changeRequest`; `Sections` passes it and the previous section text to each redone child |

## Two sentences deciding one case

| sentences | order chosen |
| --- | --- |
| "Every section is written at the same time" (step 3) vs "only those sections go through step 3 again" (step 5) | the more specific wins: on a later round `Sections` spawns only the named sections (`redo`); the others stay as they are in the shared data. Prompt (`Draft`: revise `previous` to meet `changeRequest`) and stand-in follow it; path `changes-twice` checks it (`children`). |
| "After two rounds of fixes the section is accepted as it is" vs a redone section at step 5 | a redone section is a new child: it gets two fix rounds of its own (it "goes through step 3 again"); its notes replace the old ones. |

## Done when, otherwise, ends, loops

| row | route |
| --- | --- |
| done when the brief has 1–8 questions | `Brief` `briefed`; otherwise `unusable` back to `Brief` (loop, unbounded: the requester may decline) |
| the requester declines the brief | `abandoned` (no source end for it: the source's non-success end, `status: "withdrawn"`) |
| done when the outline has a title and one section per question with 2–3 bullets | `Outline` `outlined`; otherwise `revise` back to `Outline` (loop, bounded: `checkFailed` on the third failed check) |
| the assistant fails | `Outline` `failed` → root end |
| the requester approves the outline | `outlineApproved` → `Sections` |
| the requester sends the outline back | `sendBack` → `Outline` (loop) |
| the requester cancels at the outline | `OutlineReview` declined → `abandoned` |
| done when section.md is written without headings (and changed after a fix) | `Draft` `drafted`; otherwise `redraft` back to `Draft` (loop, bounded: `checkFailed` on the third) |
| the writer fails | `Draft` `failed` → child end `failed` |
| reviewer accepts | `Review` `accepted` → `Publish` |
| reviewer lists fixes, fewer than two fix rounds done | `Review` `fix` → `Draft` (loop) |
| reviewer lists fixes after two fix rounds | `Review` `acceptedAsIs` → `Publish` (the bound) |
| reviewer's verdict neither accept nor fix | `Review` `invalid` back to `Review` (loop, bounded: `checkFailed` on the third) |
| the reviewer fails | `Review` `failed` → child end `failed` |
| a check in the child at its bound | `checkFailed` → `Section/Failed` → `failed` |
| a section child fails | `Sections` `childFailed` → root end (engine failure) |
| every section of the round accepted | `Sections` `written` → `Collect` |
| `Collect` wrote body.md | `collected` → `Frame` |
| done when introduction.md and conclusion.md are written without headings | `Frame` `framed`; otherwise `reframe` back to `Frame` (loop, bounded: `checkFailed` on the third) |
| the assistant fails framing | `Frame` `failed` → root end |
| `Assemble` wrote report.md | `assembled` → `FinalReview` |
| the requester approves the report | `approved` end |
| the requester asks for changes to named sections | `changes` → `Sections` (loop) |
| the changes name no known section | `unclear` back to `FinalReview` (loop, unbounded) |
| the requester cancels at the final approval | `FinalReview` declined → `abandoned` |
| end `approved` | report.md holds the title, introduction, every section in outline order, conclusion, appendix when notes remain; the requester approved it (path `approved`) |
| end `abandoned` | the requester declined the brief, the outline or the final report; `status: "withdrawn"`; nothing else required (paths `abandon-outline`, `abandon-final`) |
| ends `failed`, `childFailed`, `checkFailed` | failures of the run (engine), no domain end |
| outside resources | none: the source names no outside system |

## Cast

| role | states | sends |
| --- | --- | --- |
| requester | `Brief`, `OutlineReview`, `FinalReview` | `briefed`, `unusable`, `abandoned`, `outlineApproved`, `sendBack`, `approved`, `changes`, `unclear` |
| assistant (agent) | `Outline`, `Frame`, `Sections`, `Collect`, `Assemble` | `outlined`, `framed` (its output passed the check), `written` (the join), `collected`, `assembled` (the handlers) |
| writer (agent, one per section) | `Draft`, `Publish`, `Failed` | `drafted`, `published` (the handler), `failed` |
| reviewer (agent, one per section) | `Review` | `accepted`, `fix` |
| (check) | `Outline`, `Draft`, `Review`, `Frame` | `revise`, `redraft`, `invalid`, `reframe`, `checkFailed`, `acceptedAsIs` (the bound) |

The requester is the person; writer and reviewer are roles per section (each child has its own). `Sections`, `Collect`, `Assemble` are given to the assistant `(assumed)`: the source says "the sections are joined" without saying by whom.

## Goals

- Root `Report` outcome "report.md holds the approved report: title, introduction, the sections in outline order, conclusion, appendix of remaining notes": `Brief` (subject, audience, questions), `Outline` + `OutlineReview` (approved outline), `Sections` + `Section` (each section accepted, in shared data), `Collect` (body in outline order under the title), `Frame` (introduction, conclusion), `Assemble` (report.md with appendix), `FinalReview` (approval).
- "or abandoned when the requester cancels": `Brief`, `OutlineReview`, `FinalReview` declines.
- `Section` outcome "shared sections/<n>.md holds the accepted section and notes/<n>.md the reviewer's remaining notes": `Draft` (text), `Review` (verdict, notes), `Publish` (shared files), `Failed` (its failure).
- Actions the source assigns: propose and revise the outline — `Outline` (assistant); write each section — `Draft` (writer); review it — `Review` (reviewer); join the sections — `Collect`/`Assemble` (assistant, assumed); introduction and conclusion — `Frame` (assistant); approve or ask changes — `FinalReview` (requester).
