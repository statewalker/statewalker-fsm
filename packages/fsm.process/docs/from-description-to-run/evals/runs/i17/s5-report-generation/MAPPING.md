# MAPPING — Writing a technical report

Source: `evals/scenarios/s5-report-generation/source.md`. Processes: `Report` (root) and `Section` (one child per section).

## Stages

| source | state | kind |
| --- | --- | --- |
| "A requester asks for a technical report on a subject." | `Report` (root), started with no parameters | the run |
| "The requester gives the subject, the audience, and up to eight questions the report must answer." | `Report/Brief` | a person's step (form), re-asked until it has a subject, an audience and one to eight questions |
| "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)." | `Report/DraftOutline` | agent work (assistant), checked (title, one section per question, 2–3 bullets each), bounded |
| "The requester approves the outline or sends it back with comments" | `Report/ApproveOutline` | a person's choice with text (approve, sendBack + comments), showing the outline |
| "the assistant revises it until it is approved" | `ApproveOutline` `sendBack` → `DraftOutline` with the comments in `outlineComments` and as the reason | loop driven by a person, unbounded (the requester may cancel) |
| "Every section is written at the same time, each by its own writer (an AI agent)." | `Report/Sections`, child `Section` per section (keys `section-<n>-r<visit>`) | per-item children at once, a join |
| "A section is first drafted" | `Section/Draft` | agent work (writer), checked (non-empty, no `#`/`##` heading), bounded |
| "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `Section/Review` | agent work (reviewer); `verdict` accept or fix, `notes` the fixes one per line |
| "and the writer revises" | `Review` `fix` → `Draft`, the notes as reason and in `notes` | loop with no person, bounded by the source |
| "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it." | `Review` `acceptedAsIs` → `Publish`; `keptNotes` → shared `sections/<n>.notes.md` | the review's bound (check's own event) |
| (engine) the child's result to the parent | `Section/Publish` | code: shared `sections/<n>.md`, `sections/<n>.notes.md` |
| (engine) a check of the child failing at its bound must fail the parent | `Section/Abort` | code, returns `failed` at once |
| "When every section is accepted" | the join in `Sections` (`written`) | (join) |
| "the sections are joined in outline order under the title" | `Report/Join` | code: `body.md`, `noteList` |
| "with an introduction and a conclusion written by the assistant" | `Report/Frame` | agent work (assistant), checked (both non-empty, no `#`/`##` heading), bounded |
| "Remaining reviewer notes are listed in an appendix." | `Report/Compose` | code: `report.md` with `## Appendix: reviewer notes` when any note was kept |
| "The requester approves the report or asks for changes to named sections" | `Report/Final` | a person's choice with text (approve, changes + sections + comments), showing `report.md` |
| "only those sections go through step 3 again before the report is assembled again" | `Final` `changes` → `Sections` with `redo` (section numbers) and `changeRequest`; `Sections` spawns only those, then `Join`, `Frame`, `Compose` again | loop driven by a person, unbounded |
| (engine) a change request naming no section of the outline | `Final` `unusable` → `Final` with a note | asked until given |

## Moved or left out

| sentence | where, why |
| --- | --- |
| "up to eight questions" | `Brief`'s trigger: 1 to 8 non-empty lines, else `unusable` with a note; zero questions is read as unusable (a report must answer something; assumed, `RESULT.md`) |
| "two or three bullet points" | `DraftOutline`'s trigger checks 2–3 bullets per section (a later step, the writer and reviewer, reads them: binding) |
| "one section per question" | `DraftOutline`'s trigger checks the number of sections equals the number of questions, each section carrying its question's number |
| "against its bullet points and the audience" | `Review`'s prompt (a judgment no trigger can make); the trigger checks only the verdict's form |
| "in outline order" | `Join` writes sections by outline index, not by finishing order |
| "with the reviewer's remaining notes kept beside it" | shared `sections/<n>.notes.md` beside `sections/<n>.md`, then `Compose`'s appendix |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| brief without subject/audience, or 0 or more than 8 questions | `Brief` `unusable` back to `Brief` with `note` (loop, asked until given); path `approved-first` `forms` |
| the requester declines the brief | the source's non-success end `abandoned`, `status` `cancelled` (the source names cancel only at the outline and final approval: a decline at the brief is read as the same cancel, `RESULT.md`); path `brief-decline` `vars` |
| the outline breaks its form | `DraftOutline` `revise` back (`tries`), `checkFailed` on the third → root `checkFailed`; paths `changes` (once, `visits`), `outline-bound` |
| the requester sends the outline back | `sendBack` → `DraftOutline` (loop, two rounds on path `revised` `visits`) |
| the requester cancels at the outline (declines the form) | `ApproveOutline` `abandoned`, `status` `cancelled`; path `outline-cancel` `route` |
| a draft breaks its form, or is unchanged after a fix | `Draft` `revise` back (`draftTries`), `checkFailed` on the third → `Abort` → `failed` → parent `childFailed`; path `draft-bound` |
| the reviewer's verdict is not accept/fix, or a fix without notes | `Review` `revise` back (`reviewTries`), `checkFailed` on the third → `Abort`; path `revised` (once, `visits`); bound shares `Abort` and its end with `draft-bound` (listed in `RESULT.md`) |
| the reviewer lists fixes, fewer than two rounds of fixes so far | `Review` `fix` → `Draft` (`rounds` + 1); path `revised` |
| the reviewer lists fixes after two rounds | `Review` `acceptedAsIs` → `Publish`, notes kept; path `revised` (`files` `report.md` appendix) |
| the reviewer accepts | `Review` `accepted` → `Publish` |
| introduction/conclusion break their form | `Frame` `revise` back (`frameTries`), `checkFailed` on the third → root; paths `changes` (once), `frame-bound` |
| a writer, reviewer or the assistant fails | `failed`: `DraftOutline`, `Frame` → root `failed`; `Draft`, `Review` → child `failed` → `Sections` `childFailed` → root (listed untested for `DraftOutline`/`Frame`: no honest input makes them fail) |
| the requester asks for changes to named sections | `Final` `changes` → `Sections` (loop, path `changes` `children`) |
| change request naming no section | `Final` `unusable` → `Final`; path `changes` `forms` |
| the requester cancels at the final approval | `Final` `abandoned`, `status` `cancelled`; path `final-cancel` `route` |
| success | `Final` `approved`: `report.md` approved; path `approved-first` `files` |

Ends: `approved` (report.md holds title, introduction, every section in outline order, conclusion, the appendix when notes were kept: every route into it passes `Compose`), `abandoned` (status `cancelled`: no report approved), engine `checkFailed`, `childFailed`, `failed`.

Loops: Brief re-ask; outline send-back (person); outline check (bounded 3); section fix (bounded: two rounds of fixes, then `acceptedAsIs`); draft check, review check (bounded 3); frame check (bounded 3); final changes (person); final re-ask.

No outside resource: the subject is the requester's; nothing is read from or written to an outside system.

## Ambiguities

| sentences | decision |
| --- | --- |
| "After two rounds of fixes the section is accepted as it is" vs "the reviewer either accepts it or lists what to fix, and the writer revises" | the more specific wins at the bound: reviews 1 and 2 asking fixes send the draft back (`fix`); review 3, on the twice-fixed draft, accepts it (`accepted`) or keeps its notes (`acceptedAsIs`); path `revised` `visits` |
| "only those sections go through step 3 again" vs "Every section is written at the same time" | the redo round spawns only the named sections, the others keep their shared results; path `changes` `children` |

## Cast

| role | states | sends |
| --- | --- | --- |
| requester | `Brief`, `ApproveOutline`, `Final` | `briefed`, `unusable` (`Brief`), `abandoned`, `outlineApproved`, `sendBack`, `approved`, `changes`, `unusable` (`Final`) |
| assistant | `DraftOutline`, `Sections` (assumed: the coordinator), `Join` (assumed), `Frame`, `Compose` (assumed) | `proposed`, `framed` |
| writer | `Draft`, `Abort` (assumed) | `drafted` |
| reviewer | `Review` | `accepted`, `fix` |
| (check) | `DraftOutline`, `Draft`, `Review`, `Frame`, `Brief`, `Final` | `revise`, `checkFailed`, `acceptedAsIs`, `unusable` |
| (handler, join) | `Sections`, `Join`, `Compose`, `Publish`, `Abort` | `written`, `joined`, `composed`, `published`, `failed` (engine) |

## Goals

- `Report`'s outcome "report.md, approved by the requester, holds the title, an introduction, one section per question in outline order, a conclusion, and an appendix of the reviewer's remaining notes when any were kept": `Brief` (questions, audience), `DraftOutline` + `ApproveOutline` (title, sections, order), `Sections` + `Section` (each section text, its notes), `Join` (order), `Frame` (introduction, conclusion), `Compose` (report.md, appendix), `Final` (approval).
- "or abandoned, status cancelled, when the requester cancelled": `Brief`, `ApproveOutline`, `Final` (`abandoned`).
- `Section`'s outcome "shared sections/<n>.md holds the accepted section, sections/<n>.notes.md the remaining notes": `Draft`, `Review`, `Publish`; its failure: `Abort`.
- Actions the source assigns: proposing and revising the outline — `DraftOutline`, assistant; writing each section — `Draft`, writer; checking it — `Review`, reviewer; introduction and conclusion — `Frame`, assistant; approving — `ApproveOutline`, `Final`, requester.
