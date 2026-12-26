# MAPPING: Writing a technical report

Source: `evals/scenarios/s5-report-generation/source.md`. Two processes: `TechnicalReport` (the root) and `ReportSection` (one child per section).

## Stages

| source | state | kind |
| --- | --- | --- |
| "A requester asks for a technical report on a subject." | the start of `TechnicalReport` | the requester starts the run; no start parameter carries the subject, since step 1 asks for it |
| "The requester gives the subject, the audience, and up to eight questions the report must answer." | `TechnicalReport/Brief` | a person's form; the count checked against `maxQuestions` (default 8), at least one |
| "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)." | `TechnicalReport/Outline` | agent work; its table checks the title, one section per question, headings, 2 or 3 points |
| "The requester approves the outline or sends it back with comments; the assistant revises it until it is approved." | `TechnicalReport/ApproveOutline` | a person's approval; `sentBack` returns to `Outline` with the comments (loop through a person, unbounded: "until it is approved") |
| "Every section is written at the same time, each by its own writer (an AI agent)." | `TechnicalReport/Sections` | per-item work, all at once: one `ReportSection` per section, joined when all end |
| "A section is first drafted … and the writer revises." | `ReportSection/Write` | agent work; the first visit drafts, a later one revises |
| "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `ReportSection/Review` | agent work, a reviewer's verdict: `accepted` or `fixesAsked` |
| "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it." | `ReportSection/Review` (`acceptedAsIs`), `ReportSection/Publish` | a bound on the loop (`maxFixRounds`, default 2); the notes written beside the section |
| (engine) the child's result handed back, for "the sections are joined" | `ReportSection/Publish` | a composed file: `sections/<id>.md`, `notes/<id>.md` in the shared data |
| "When every section is accepted, the sections are joined in outline order" | `TechnicalReport/Assemble/Join` | a composed file, `body.md` |
| "with an introduction and a conclusion written by the assistant" | `TechnicalReport/Assemble/Frame` | agent work |
| "under the title … Remaining reviewer notes are listed in an appendix." | `TechnicalReport/Assemble/Compose` | a composed file, `report.md` |
| "The requester approves the report or asks for changes to named sections" | `TechnicalReport/ApproveReport` | a person's approval; `changesAsked` names sections by id |

## Sentences moved, ordered or left out

| source | where, and why |
| --- | --- |
| "only those sections go through step 3 again before the report is assembled again" | `Sections` revisited: its `skipIf` leaves out the sections not in `redo`; then `Assemble` again, whole (the introduction and conclusion too, as step 4 says) |
| "Every section is written at the same time" | the spawn of `Sections` starts all children on entry |
| "in outline order" | the order of the list `sections` |
| "under the title" | `Compose` puts the `title` first; `Join` holds the sections only |
| "Remaining reviewer notes" when there are none | no appendix: `Compose` writes it only when a section has notes (assumed) |
| "(another AI agent)" | `Review` is a separate agent call, with no access to the writer's conversation |

## Required contents

| item | carried to its writer by |
| --- | --- |
| subject, audience, questions | `Brief` → `subject`, `audience`, `questions` → inputs of `Outline`; `subject`, `audience` → parameters of `ReportSection`, inputs of `Frame` |
| title | `Outline` → `title` → `ApproveOutline`, `Sections`, `Frame`, `Compose` |
| a heading and two or three bullet points per section | `Outline` → `sections` (`id`, `question`, `heading`, `points`) → parameters of `ReportSection` |
| the requester's comments on the outline | `ApproveOutline` → `outlineComments` → `Outline`; also an input of `Sections`, so that the engine shows it to the writers and reviewers (a comment such as "at most 150 words" has no place in a heading or a bullet point) |
| what the reviewer lists to fix | `Review` → `notes` → `Write` |
| the changes asked at the final approval | `ApproveReport` → `redo`, `changes` → `Sections` → parameters `request` and `previous` of `ReportSection` |
| title, introduction, sections, conclusion, appendix | `Compose` (`report.md`) |

## Done when, otherwise

| row | rule or route |
| --- | --- |
| "up to eight questions" | `Brief`'s `briefed` rule; none, or more than `maxQuestions`: asked again (`reask`) |
| "one section per question", "two or three bullet points" | `Outline`'s `outlined` rule; not met: `revise`, then `checkFailed` after three calls |
| "until it is approved" | `ApproveOutline`'s `outlineApproved` |
| "sends it back with comments" without a comment | asked again (`reask`) |
| a section is done | `accepted`, or `acceptedAsIs` at the bound; then `published` |
| "When every section is accepted" | `Sections`' join, `sectionsAccepted` |
| a writer's or reviewer's output never usable | the child ends on `checkFailed`; the parent's join sends `incomplete`, `missing` naming the headings (the source names no such case, engine only) |
| an agent call fails | `failed`; in a child, `childFailed` in the parent |
| introduction or conclusion never usable | `checkFailed` from `Frame` |
| "asks for changes to named sections" naming none, an unknown one, or no change | asked again (`reask`) |
| "abandoned when the requester cancels at the outline or at the final approval" | a decline of `ApproveOutline` or `ApproveReport`: `abandoned`, `status` naming where |
| the requester declines the brief | `abandoned` too (assumed): the source's only non-success end |

## Two sentences deciding one case differently

| sentences | order chosen |
| --- | --- |
| "the reviewer either accepts it or lists what to fix, and the writer revises" and "After two rounds of fixes the section is accepted as it is" | the second is more specific: a third list of fixes does not go to the writer, it is kept as the remaining notes. `acceptedAsIs` stands before `fixesAsked`; cases "third list of fixes" and "second list of fixes" of `Review` |

## Ends

| end | what holds |
| --- | --- |
| `approved` | `report.md` approved by the requester |
| `abandoned` | the requester cancelled; no approved report |
| `incomplete`, `checkFailed`, `failed`, `childFailed` | the engine's: agent work that could not be used; not in the source |

## Loops

| loop | bound |
| --- | --- |
| `Outline` ↔ `ApproveOutline` | none, a person's |
| `Write` ↔ `Review` | `maxFixRounds` rounds of fixes, counted in `fixRounds`; two rounds are three drafts in all |
| `ApproveReport` → `Sections` | none, a person's |
| `Brief`, `ApproveOutline`, `ApproveReport` asked again (`reask`) | none, a person may decline |
| an agent's own check (`revise`: `Outline`, `Write`, `Review`, `Frame`) | three calls, then `checkFailed` |

Outside resources: none.

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `TechnicalReport`) | `Brief`, `ApproveOutline`, `ApproveReport` | `briefed`, `abandoned`, `outlineApproved`, `sentBack`, `approved`, `changesAsked` |
| assistant | `Outline`, `Frame` | |
| writer | `Write` | |
| reviewer | `Review` | `accepted`, `fixesAsked` |
| (check) | `Outline`, `Write`, `Review`, `Frame` | `outlined`, `drafted`, `acceptedAsIs`, `framed`, `revise`, `checkFailed` |
| (handler) | `Join`, `Compose`, `Publish` | `joined`, `composed`, `published` |
| (join) | `Sections` | `sectionsAccepted`, `incomplete` |

## Goals

- `TechnicalReport`'s outcome "report.md, approved by the requester" (`approved`): `Brief` (subject, audience, questions), `Outline` (title, sections), `ApproveOutline` (the outline's approval), `Sections` (every section accepted), `Assemble` (report.md), `ApproveReport` (the approval).
- "or no approved report, when the requester cancelled" (`abandoned`): `Brief`, `ApproveOutline`, `ApproveReport` (`status`).
- Engine ends: "a section is missing" (`incomplete`) and "a section's work crashed" (`childFailed`): `Sections`; "an agent's output never passed its check" (`checkFailed`) and "an agent's work failed" (`failed`): `Outline`, `Assemble` (`Frame`).
- `Assemble`'s outcome "report.md: title, introduction, sections in outline order, conclusion, appendix when notes remain": `Join` (the sections in order), `Frame` (introduction, conclusion), `Compose` (the title, the whole, the appendix).
- `ReportSection`'s outcome "the accepted section, the remaining notes beside it": `Write` (the text), `Review` (the acceptance, the notes), `Publish` (both files).
- Actions: "proposes an outline", "revises it": assistant in `Outline`; "approves the outline or sends it back": requester in `ApproveOutline`; "drafted", "revises": writer in `Write`; "checked", "accepts it or lists what to fix": reviewer in `Review`; "introduction and a conclusion written": assistant in `Frame`; "approves the report or asks for changes": requester in `ApproveReport`.
