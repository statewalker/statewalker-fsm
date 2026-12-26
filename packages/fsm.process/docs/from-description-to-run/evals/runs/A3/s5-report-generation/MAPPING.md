# MAPPING: Writing a technical report

Source: `evals/scenarios/s5-report-generation/source.md`. Processes: `TechReport` (the root) and `ReportSection` (one child per section).

## Stages

| source | state | kind |
| --- | --- | --- |
| "A requester asks for a technical report on a subject"; "The requester gives the subject, the audience, and up to eight questions the report must answer" | `TechReport/Brief` | a person's form; at least one question and at most `maxQuestions` (8), else asked again |
| "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)" | `TechReport/Outline` | agent work; its table checks the title, one section per question, 2 or 3 points each |
| "The requester approves the outline or sends it back with comments" | `TechReport/ApproveOutline` | a person's decision; `outlineSentBack` returns to `Outline` with the comments |
| "Every section is written at the same time, each by its own writer (an AI agent)" | `TechReport/Sections` | per-item work, in parallel: one `ReportSection` child per section |
| "A section is first drafted"; "the writer revises" | `ReportSection/Write` | agent work: the first draft and every revision |
| "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `ReportSection/Review` | agent work, a verdict; checklist: each bullet point covered, fit for the audience |
| "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it" | `ReportSection/Review` (`acceptedAsIs`), `ReportSection/Publish` | a bound on the loop; the notes go to `notes/<id>.md` beside `sections/<id>.md` |
| (engine) the section handed back to the report; serves "When every section is accepted, the sections are joined" | `ReportSection/Publish` | a composed file (shared data) |
| "When every section is accepted, the sections are joined in outline order" | `TechReport/JoinSections` | a composed file, `body.md`, which the introduction's writer reads |
| "with an introduction and a conclusion written by the assistant" | `TechReport/Introduce` | agent work, two files |
| "under the title, with an introduction and a conclusion"; "Remaining reviewer notes are listed in an appendix" | `TechReport/Assemble` | a composed file, `report.md` |
| "The requester approves the report or asks for changes to named sections" | `TechReport/ApproveReport` | a person's decision |
| "only those sections go through step 3 again before the report is assembled again" | `TechReport/Sections` (`skipIf`), then `JoinSections`, `Introduce`, `Assemble` | per-item work on the sections in `redo` only |

## Sentences moved or left out

| sentence | where, why |
| --- | --- |
| "the assistant revises it until it is approved" | the loop `ApproveOutline` → `Outline`, through a person, unbounded as the source says |
| "The report ends approved, or abandoned when the requester cancels at the outline or at the final approval" | the ends `approved` and `abandoned` |

## Required contents

| item | carried to its writer by |
| --- | --- |
| subject, audience | variables set by `Brief`, inputs of `Outline` and `Introduce`; parameters of `ReportSection` |
| questions | variable `questions`, input of `Outline`; each section carries its own `question` to its child |
| title, headings, bullet points | outputs `title` and `sections` of `Outline`; parameters `heading`, `points` of the child |
| the requester's comments on the outline | `outlineComments` (all rounds), input of `Outline`, parameter of the child, input of `Introduce`: a comment such as a length binds the writers too |
| what to fix | `notes`, output of `Review`, input of `Write` |
| changes asked at the final approval | `changes`, a parameter of the children in `redo`, with the text sent back in `previous` |
| appendix of remaining notes | `notes/<id>.md` in the shared data, read by `Assemble` |

## Done when, otherwise

| row | rule or route |
| --- | --- |
| a brief with no question, or more than `maxQuestions` | asked again (`reask`), saying why |
| the outline is complete | `outlined`: a title, a section per question, unique ids, 2 or 3 points each |
| the outline fails its check | `revise` back to `Outline`; `checkFailed` after three calls |
| the outline is sent back without comments | asked again: "sends it back with comments" |
| a section is accepted | `accepted`: the verdict is `accept` |
| the reviewer lists fixes, rounds left | `fixesListed` back to `Write`, `fixRounds` raised by one |
| the reviewer lists fixes, no rounds left | `acceptedAsIs`, on to `Publish` with the notes |
| a section or a review fails its own check | `revise`; after three calls `checkFailed`, which ends the child, then the parent on `incomplete` |
| every section is accepted | `sectionsAccepted`: every child of the visit ended on `published` |
| changes asked for a section the report does not have, or with no text | asked again |
| an agent fails | `failed` (in a child: `childFailed` in the parent) |

## Loops

| loop | bound |
| --- | --- |
| `Outline` ↔ `ApproveOutline` | a person; none |
| `Write` ↔ `Review` | `maxFixRounds` (2) rounds of fixes: draft, review, fix 1, review, fix 2, review; the last review gives the remaining notes |
| `ApproveReport` → `Sections` → … → `ApproveReport` | a person; none. Each redone section has its own two rounds, since it "goes through step 3 again" |
| `Brief`, `ApproveOutline`, `ApproveReport` asked until usable | a person; none |

## Ends

| end | what the source requires of it |
| --- | --- |
| `approved` | `report.md` approved by the requester |
| `abandoned` | the requester cancelled at the outline or the final approval (a decline of the form); a brief declined goes here too (assumed) |
| `incomplete` | (engine, assumed) a section ended without its text; `missing` names it |
| `checkFailed`, `failed`, `childFailed` | (engine) the run failed |

Outside resources: none. Sentences deciding one case differently: none.

The root has eight states, kept flat: a composite over `JoinSections`, `Introduce` and `Assemble` would read most of the record (title, subject, audience, sections, comments) from outside.

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `TechReport`) | `Brief`, `ApproveOutline`, `ApproveReport` | `briefed`, `outlineApproved`, `outlineSentBack`, `approved`, `changesAsked`, `abandoned` |
| assistant | `Outline`, `Introduce` | |
| writer | `Write` | |
| reviewer | `Review` | `accepted`, `fixesListed` |
| (check) | `Outline`, `Introduce`, `Write`, `Review` | `outlined`, `introduced`, `drafted`, `acceptedAsIs`, `revise`, `checkFailed` |
| (handler) | `JoinSections`, `Assemble`, `Publish` | `joined`, `assembled`, `published` |
| (join) | `Sections` | `sectionsAccepted`, `incomplete` |

## Goals

- `TechReport`, "report.md is the technical report the requester approved" (`approved`): `Brief` (what it must answer), `Outline` and `ApproveOutline` (title, sections), `Sections` (each text), `JoinSections` (outline order), `Introduce` (introduction, conclusion), `Assemble` (report.md, the appendix), `ApproveReport` (the approval).
- "or the requester cancelled it" (`abandoned`, `status` naming where): `Brief`, `ApproveOutline`, `ApproveReport`.
- "a section is missing" (`incomplete`, `missing` naming it): `Sections`.
- "an agent's work never passed its check" (`checkFailed`): `Outline`, `Introduce`; "an agent could not work" (`failed`): `Outline`, `Introduce`; "a section's agent could not work" (`childFailed`): `Sections`.
- `ReportSection`, "sections/<id>.md holds the accepted text": `Write` (the text), `Review` (the acceptance), `Publish` (the file); "notes/<id>.md the reviewer's remaining notes": `Review` (the notes), `Publish` (the file).
- Actions the source assigns: propose the outline: `Outline`, assistant; write and revise a section: `Write`, writer; check it: `Review`, reviewer; write the introduction and the conclusion: `Introduce`, assistant; approve: `ApproveOutline`, `ApproveReport`, requester.
