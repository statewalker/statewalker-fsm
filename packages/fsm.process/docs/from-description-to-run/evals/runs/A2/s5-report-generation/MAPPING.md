# MAPPING: Writing a technical report

Source: `evals/scenarios/s5-report-generation/source.md`. Processes: `Report` (the root), `ReportSection` (one child per section).

## Stages

| source | state | kind |
| --- | --- | --- |
| "A requester asks for a technical report on a subject"; "The requester gives the subject, the audience, and up to eight questions the report must answer" | `Report/Brief` | a person's form; the questions one per line, 1 to `maxQuestions` (8), asked again when unusable |
| "The assistant proposes an outline: a title and one section per question"; "the assistant revises it until it is approved" | `Report/Outline` | agent work; the comment and the previous outline are its inputs on a revision |
| "The requester approves the outline or sends it back with comments" | `Report/ApproveOutline` | a person's approval; `sentBack` to `Outline` (loop through a person, unbounded: "until it is approved") |
| "Every section is written at the same time, each by its own writer (an AI agent)"; "When every section is accepted" | `Report/Sections` | a parallel group: one `ReportSection` child per section, joined when every child ended `published` |
| "A section is first drafted … and the writer revises" | `ReportSection/Draft` | agent work (the writer) |
| "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `ReportSection/Review` | agent work (the reviewer), its verdict and notes read by the table |
| "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it" | `ReportSection/Review` (`acceptedAsIs`), `ReportSection/Publish` | the bound of the loop (`maxFixRounds`, 2); the notes in `notes/<id>.json` beside `sections/<id>.md` |
| "the sections are joined in outline order" | `Report/Collect` | (engine) a composed file, body.md: an agent sees only its instance's files, and the introduction's writer needs the sections |
| "with an introduction and a conclusion written by the assistant" | `Report/Introduce` | agent work |
| "joined in outline order under the title"; "Remaining reviewer notes are listed in an appendix" | `Report/Assemble` | a composed file, report.md |
| "The requester approves the report or asks for changes to named sections" | `Report/Approve` | a person's form: `approved`, or `changesAsked` back to `Sections` |
| "only those sections go through step 3 again before the report is assembled again" | `Report/Sections` (`redo`, `skipIf`), then `Collect`, `Introduce`, `Assemble` | the named sections only are spawned again, with the request and their last text |
| "The report ends approved, or abandoned when the requester cancels at the outline or at the final approval" | ends `approved`, `abandoned` | |

## Required contents

| item | carried by |
| --- | --- |
| subject, audience, questions | `Brief` sets `subject`, `audience`, `questions`; inputs of `Outline`; `subject`, `audience`, the section's `question` are parameters of `ReportSection` |
| "a title and one section per question (each section with a heading and two or three bullet points of what it will say)" | `Outline`'s outputs `title`, `sections` (`number`, `question`, `heading`, `points`), every part a clause of the rule `outlined` |
| "against its bullet points and the audience" | parameters `points`, `audience`, shown to `Draft` and `Review` |
| report: title, introduction, sections in outline order, conclusion, appendix of remaining notes | `Assemble`'s `write`; the appendix only when a note remains |

## Done when, otherwise

| row | rule or route |
| --- | --- |
| an outline is done | `outlined`: every question has one section, numbers 1 to n, two or three points each; else `revise`; `checkFailed` after three tries |
| a section is done | `accepted`, or `acceptedAsIs` once `maxFixRounds` fixes were made; else `fix` back to `Draft` |
| a draft is malformed (empty, or starting with a heading) | `revise`, `checkFailed` after three tries |
| a review is malformed (a fix without notes) | `revise`, `checkFailed` after three tries |
| all sections are done | `written`; a child that ended without its section: `incomplete` (assumed end) |
| the introduction or conclusion is malformed | `revise`, `checkFailed` |
| an agent fails | `failed` in its process; in a child, `childFailed` in `Report` |
| the brief is unusable (no question, more than eight) | asked again (`reask`) |
| changes asked without a known section, or without saying what | asked again (`reask`) |
| the requester cancels (declines a form) | `abandoned`, `status` naming where; at the brief too (assumed) |

## Loops

| loop | bound |
| --- | --- |
| `ApproveOutline` `sentBack` → `Outline` | none (a person) |
| `Review` `fix` → `Draft` | `maxFixRounds`: two rounds of fixes, so three drafts and three reviews at most |
| `Approve` `changesAsked` → `Sections` | none (a person); each time the fix rounds start anew ("go through step 3 again") |
| `Brief`, `Approve` asked again | none (the requester may cancel) |

Outside resources: none.

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `Report`) | `Brief`, `ApproveOutline`, `Approve` | `briefed`, `outlineApproved`, `sentBack`, `approved`, `changesAsked`, `abandoned` |
| assistant | `Outline`, `Introduce` | |
| writer | `Draft` | |
| reviewer | `Review` | `accepted`, `fix` |
| (check) | `Outline`, `Introduce`, `Draft`, `Review` | `outlined`, `introduced`, `drafted`, `acceptedAsIs`, `revise`, `checkFailed` |
| (join) | `Sections` | `written`, `incomplete` |
| (handler) | `Collect`, `Assemble`, `Publish` | `collected`, `assembled`, `published` |

## Goals

- `Report`: "report.md, approved by the requester" (`approved`): `Assemble` (the file), `Approve` (the approval).
  - its title and its sections' plan: `Outline`, approved in `ApproveOutline`; what it must answer: `Brief`.
  - its sections, in outline order: `Sections`, `Collect`; its introduction and conclusion: `Introduce`.
- `Report`: "abandoned, status saying where the requester cancelled" (`abandoned`): `Brief`, `ApproveOutline`, `Approve`.
- `Report`: "missing names the sections not written" (`incomplete`): `Sections`.
- `Report`: an agent's work never passed its check (`checkFailed`): `Outline`, `Introduce`; an agent failed (`failed`): `Outline`, `Introduce`; a section's agent failed (`childFailed`): `Sections`.
- `ReportSection`: "the section and the reviewer's remaining notes in the shared data" (`published`): `Draft` (the text), `Review` (the acceptance, the notes), `Publish` (both files).
- Actions: "proposes an outline", "revises it": `Outline`, assistant; "written", "revises": `Draft`, writer; "checked", "lists what to fix": `Review`, reviewer; "an introduction and a conclusion written": `Introduce`, assistant; "joined", "listed in an appendix": `Collect`, `Assemble`, handler; "approves", "sends it back", "asks for changes", "cancels": requester.
