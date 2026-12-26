# MAPPING: writing a technical report

Source: `evals/scenarios/s5-report-generation/source.md`. Two processes: `Report` (root) and `Section` (one child per section).

## Stages

| source | state | kind |
| --- | --- | --- |
| "The requester gives the subject, the audience, and up to eight questions the report must answer." | `Report/Brief` | a person's form; the bound is the parameter `maxQuestions` (default 8) |
| "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)." | `Report/Outline` | agent work, its table checking the title, one section per question, 2 or 3 points each |
| "The requester approves the outline or sends it back with comments; the assistant revises it until it is approved." | `Report/ApproveOutline` | a person's approval; `outlineSentBack` returns to `Outline`, unbounded ("until it is approved") |
| "Every section is written at the same time, each by its own writer (an AI agent)." | `Report/Sections` | a fan-out: one `Section` child per section, joined on every child published |
| "A section is first drafted" … "and the writer revises" | `Section/Draft` | agent work (the first draft, each revision) |
| "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `Section/Review` | agent work: a verdict and a list of notes |
| "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it." | `Section/Review` (`acceptedAsIs`), `Section/Publish` | the bound of the loop (`maxFixRounds`, default 2), sent by the check; `Publish` writes `sections/<id>.md` and, beside it, `notes/<id>.md` |
| "When every section is accepted, the sections are joined in outline order" | `Report/Assemble/JoinSections` | a composed file, `body.md` |
| "with an introduction and a conclusion written by the assistant" | `Report/Assemble/Frame` | agent work: `introduction.md`, `conclusion.md` |
| "under the title" … "Remaining reviewer notes are listed in an appendix." | `Report/Assemble/Compose` | a composed file, `report.md`: title, introduction, body, conclusion, appendix |
| "The requester approves the report or asks for changes to named sections" | `Report/ApproveReport` | a person's form: `approve`, or `changes` with the section ids and what to change |
| "only those sections go through step 3 again before the report is assembled again" | `Report/Sections` (later visit) | the spawn's `skipIf` skips each section published and not named in `redo` |

## Sentences moved, implied or left out

| source | where, why |
| --- | --- |
| "A requester asks for a technical report on a subject." | the start of the run; the subject itself comes with `Brief` |
| (engine) grouping of step 4 | `Assemble` is a composite: its leaves share `body.md`, `introduction.md`, `conclusion.md`; its result is `report.md` |
| (engine) comments on the outline that bind later work | `outlineComments` (every comment, in order) is an input of `Outline`, `Sections`, `Frame` and a parameter of `Section` |
| (engine) publishing a child's result ("kept beside it") | `Section/Publish`: a child hands its result back through shared data |

Nothing is out of scope: the source has no step after its two ends.

## Required contents

| item | carried by |
| --- | --- |
| subject, audience, questions | `Brief` sets `subject`, `audience`, `questions`; inputs of `Outline`, `Sections`, `Frame`; parameters of `Section` (its own `question`) |
| title | `Outline` → `title`; `Compose` puts it first |
| one section per question, heading, two or three points | `Outline` → `sections` (`id`, `question`, `heading`, `points`); parameters of `Section` |
| what to fix | `Review` → `fixes`, input of `Draft` |
| changes asked at the final approval | `ApproveReport` → `redo`, `changes`; parameters `changes`, `previous` of `Section` |
| remaining notes | `Review` → `remaining` → `Publish` (`notes/<id>.md`) → `Compose` (appendix) |

## Done when, otherwise

| row | rule or route |
| --- | --- |
| the brief is usable: a subject, an audience, one to `maxQuestions` questions | `Brief` `briefed`; otherwise the engine asks again (`reask`) with the message |
| the outline is well formed | `Outline` `outlined`; otherwise `revise`, `checkFailed` after three calls |
| sent back "with comments" | `ApproveOutline` `outlineSentBack` needs a comment; otherwise `reask` |
| a section is drafted: `section.md` holds text without a title of its own | `Section/Draft` `drafted`; otherwise `revise`, `checkFailed` after three calls |
| a section is accepted | `Review` `accepted` (verdict accept, no notes) or `acceptedAsIs` (fix asked after `maxFixRounds` rounds); a verdict that contradicts its notes: `revise`, then `checkFailed` |
| "When every section is accepted" | `Sections` `written`: every child ended `published`; otherwise `incomplete` (a child's check gave up; `missing` names the sections), or `childFailed` (a child failed) |
| the introduction and conclusion are written | `Frame` `framed`; otherwise `revise`, `checkFailed` after three calls |
| the body and the report are composed | `JoinSections` `joined`, `Compose` `assembled` |
| changes name existing sections and say what to change | `ApproveReport` `changesAsked`; otherwise `reask` |
| a child process ends | `published`, or the engine's `failed`, `checkFailed` |

## Ends

| end | what the source requires |
| --- | --- |
| `approved` | "The report ends approved": report.md is the version the requester approved |
| `abandoned` | "abandoned when the requester cancels at the outline or at the final approval": the decline of either form; also of the brief (assumed). `status` names where |
| `incomplete`, `failed`, `childFailed`, `checkFailed` | not in the source: an agent could not do its work; the run stops there |

## Loops

| loop | bound |
| --- | --- |
| `Outline` ↔ `ApproveOutline` | none: "until it is approved" |
| `Section/Draft` ↔ `Section/Review` (`fixesAsked`) | `maxFixRounds` = 2 rounds of fixes: at most three drafts and three reviews |
| `ApproveReport` → `Sections` → `Assemble` | none stated: the requester may approve or cancel each time |
| the asks repeated until usable (`reask`) | none: the requester may decline |

## Outside resources

None: no repository, tracker, email or URL.

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `Report`) | `Brief`, `ApproveOutline`, `ApproveReport` | `briefed`, `outlineApproved`, `outlineSentBack`, `approved`, `changesAsked`, `abandoned` |
| assistant | `Outline`, `Frame` | |
| writer | `Draft` | |
| reviewer | `Review` | `accepted`, `fixesAsked` |
| (check) | `Outline`, `Frame`, `Draft`, `Review` | `outlined`, `framed`, `drafted`, `acceptedAsIs`, `revise`, `checkFailed` |
| (handler) | `JoinSections`, `Compose`, `Publish` | `joined`, `assembled`, `published` |
| (join) | `Sections` | `written`, `incomplete` |

## Goals

- `Report`: "report.md is the report the requester approved" (`approved`): `Assemble` (report.md), `ApproveReport` (the approval).
- `Report`: "the report answers every question of the brief, one section each" (`approved`): `Brief` (the questions), `Outline` (one section per question), `ApproveOutline` (the approved outline), `Sections` (the accepted texts).
- `Report`: "when the requester cancelled, status says at which step" (`abandoned`): `Brief`, `ApproveOutline`, `ApproveReport`.
- `Report`: "when a section could not be written, missing names it" (`incomplete`): `Sections`.
- `Report`: an agent could not do its work (`failed`, `checkFailed`, `childFailed`): `Outline`, `Assemble`, `Sections`; engine ends, no outcome fact.
- `Assemble`: "report.md holds the title, the introduction, every section in outline order, the conclusion": `JoinSections` (the sections in order), `Frame` (introduction, conclusion), `Compose` (the whole).
- `Assemble`: "when reviewer notes remain, an appendix listing them": `Compose`.
- `Section`: "sections/<id>.md holds the accepted section" (`published`): `Draft` (the text), `Review` (the acceptance), `Publish` (the file); "notes/<id>.md the reviewer's remaining notes": `Review`, `Publish`.
- Action "the assistant revises it": `Outline`, assistant. Action "the writer revises": `Section/Draft`, writer. Action "lists what to fix": `Section/Review`, reviewer.
