# Mapping: Writing a technical report

States are written `Process/State`. `ProduceReport` is a composite of `TechnicalReport`; `ReportSection` is the child process it spawns.

## Stages, decisions, people, waits, parallel groups

| source | state | kind | events |
| --- | --- | --- | --- |
| "A requester asks for a technical report on a subject." | `TechnicalReport/TechnicalReport` | the whole process | ends: see Ends |
| "The requester gives the subject, the audience, and up to eight questions the report must answer." | `TechnicalReport/Brief` | a person's step (wait) | `briefed`, `briefDeclined` (asked again), `reask` (an unusable answer is asked again) |
| "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)." | `TechnicalReport/Propose` | agent work | `proposed`, `revise` (the check sends it back), `checkFailed` (rounds used up), `failed` |
| "The requester approves the outline or sends it back with comments; the assistant revises it until it is approved." | `TechnicalReport/Review` | a person's decision (wait) | `outlineApproved`, `sentBack` (to `Propose`), `abandoned`, `reask` |
| "Every section is written at the same time, each by its own writer (an AI agent)." | `TechnicalReport/Sections` (in `TechnicalReport/ProduceReport`) | parallel group, one `ReportSection/ReportSection` child per section | `written`, `checkFailed` |
| steps 3 to 5 as one composite | `TechnicalReport/ProduceReport` (engine) | composite | `approved`, `abandoned`, `checkFailed` |
| "A section is first drafted" | `ReportSection/Draft` | agent work (writer) | `drafted`, `revise`, `checkFailed` |
| "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `ReportSection/Review` | agent decision (reviewer) | `accepted`, `fixesAsked`, `acceptedAsIs`, `revise`, `checkFailed` |
| "and the writer revises." | `ReportSection/Revise` | agent work (writer) | `revised`, `revise`, `checkFailed` |
| "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it." | `ReportSection/Review`, then `ReportSection/Publish` | decision, then code | `acceptedAsIs`, `published` |
| "When every section is accepted, the sections are joined in outline order under the title" | `TechnicalReport/Gather` (engine: joins the sections), `TechnicalReport/Assemble` (adds the title) | code | `gathered`, `assembled` |
| "with an introduction and a conclusion written by the assistant." | `TechnicalReport/Frame` | agent work | `framed`, `revise`, `checkFailed` |
| "Remaining reviewer notes are listed in an appendix." | `TechnicalReport/Assemble` | code | `assembled` |
| "The requester approves the report or asks for changes to named sections" | `TechnicalReport/Approve` | a person's decision (wait) | `approved`, `changesAsked`, `abandoned`, `reask` |
| "only those sections go through step 3 again before the report is assembled again." | `TechnicalReport/Sections` | parallel group over the named sections | `written` |

## Ends

| source | end | what holds there |
| --- | --- | --- |
| "The report ends approved" | `approved`, from `Approve` | `report.md` holds the assembled report and the requester approved it |
| "or abandoned when the requester cancels at the outline or at the final approval." | `abandoned`, from `Review` or `Approve` | the requester cancelled; from `Review` no section has been written |
| (engine) | `checkFailed`, from `Propose` or `ProduceReport` (`Sections`, `Frame`) | an agent's work did not pass its check within its rounds, or a section child did not publish; no approval |
| (engine) | `failed`, from `Propose` | `Propose` failed; no outline was approved |
| (child) | `published`, from `ReportSection/Publish` | `sections/<id>.md` and `notes/<id>.md` are in the shared data |
| (child, engine) | `checkFailed`, from `Draft`, `Review` or `Revise` | the section was not published |

## Loops

| source | loop | bound |
| --- | --- | --- |
| "the assistant revises it until it is approved" | `Review` `sentBack` → `Propose` `proposed` → `Review` | none: the requester ends it |
| "the reviewer either accepts it or lists what to fix, and the writer revises" | `Review` `fixesAsked` → `Revise` `revised` → `Review` | two rounds of fixes, then `acceptedAsIs` |
| "asks for changes to named sections" | `Approve` `changesAsked` → `Sections` → `Gather` → `Frame` → `Assemble` → `Approve` | none: the requester ends it |
| "The requester gives the subject, the audience, and up to eight questions" (asked until usable) | `Brief` `reask`, `briefDeclined` → `Brief` | none |
| "approves the outline or sends it back", "approves the report or asks for changes" (asked until usable) | `Review` `reask`, `Approve` `reask` | none |
| (engine) | `Draft`, `Review`, `Revise`, `Propose`, `Frame`: `revise` back to itself | 3 rounds, then `checkFailed` |

## Sentences left out

| source | why |
| --- | --- |
| "# Writing a technical report" | the title; it names the process and orders no work |

No other sentence of the source is left out.

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run) | `Brief`, `Review`, `Approve` | `briefed`, `briefDeclined`, `sentBack`, `outlineApproved`, `approved`, `changesAsked`, `abandoned` |
| assistant | `Propose`, `Frame` | `proposed`, `framed` |
| writer | `Draft`, `Revise` | `drafted`, `revised` |
| reviewer | `Review` | `accepted`, `fixesAsked` |
| (check) | `Draft`, `Review`, `Revise`, `Propose`, `Frame`, `Publish`, `Gather`, `Assemble` | `revise`, `checkFailed` (`Draft`, `Review`, `Revise`, `Propose`, `Frame`), `acceptedAsIs`, `published`, `gathered`, `assembled` |
| (join) | `Sections` | `written`, `checkFailed` (`Sections`) |
| (handler) | `Propose` | `failed` |

## Goals

- The requester approved the report: `TechnicalReport/Approve`; holds at `approved`.
- `report.md` holds the title, an introduction, every section in outline order, a conclusion and the appendix of remaining notes: `TechnicalReport/Assemble` (from `Gather` and `Frame`); holds at `approved`, and at `abandoned` when the cancel is at the final approval.
- Or the requester cancelled and the report is abandoned: `TechnicalReport/Review` or `TechnicalReport/Approve`; holds at `abandoned`.
- No approval, because a check's rounds ran out or a section was not published: `TechnicalReport/Propose` or `TechnicalReport/ProduceReport`; holds at `checkFailed`.
- No approval, because the outline step failed: `TechnicalReport/Propose`; holds at `failed`.

Composite `ProduceReport`:

- `report.md` is assembled: `Assemble`, when the run got that far.
- The requester approved (`approved`) or cancelled (`abandoned`): `Approve`.

Child `ReportSection`:

- `sections/<id>.md` and `notes/<id>.md` are in the shared data: `Publish`; holds at `published`.
