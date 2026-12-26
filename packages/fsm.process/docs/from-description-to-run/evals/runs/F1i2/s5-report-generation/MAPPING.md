# Mapping: source to chart

`R/` = `ReportSection`, `T/` = `TechnicalReport`. Each row names the state's events.

| Source words | State | Kind |
|---|---|---|
| "A requester asks for a technical report on a subject." | `TechnicalReport/TechnicalReport` | process |
| "Outline" (steps 1–2) | `TechnicalReport/Outline` (`outlineApproved`, `abandoned`, `checkFailed`, `failed`) | stage (composite) |
| "The requester gives the subject, the audience, and up to eight questions the report must answer." | `TechnicalReport/GiveBrief` (`briefGiven`, `briefDeclined`) | person |
| "The assistant proposes an outline: a title and one section per question" | `TechnicalReport/ProposeOutline` (`outlineProposed`, `revise`, `checkFailed`, `failed`) | agent stage |
| "The requester approves the outline or sends it back with comments" | `TechnicalReport/ReviewOutline` (`outlineApproved`, `outlineSentBack`, `abandoned`) | person, decision, wait |
| Steps 3–5 | `TechnicalReport/Report` (`approved`, `abandoned`, `failed`, `childFailed`, `checkFailed`) | stage (composite) |
| "Every section is written at the same time, each by its own writer (an AI agent)." | `TechnicalReport/Sections` (`written`, `failed`, `childFailed`) | parallel group (one `ReportSection` child per section) |
| One section, "first drafted, then checked" | `ReportSection/ReportSection` | child process |
| "A section is first drafted" / "the writer revises" | `ReportSection/Write` (`written`, `revise`, `failed`, `checkFailed`) | agent stage |
| "checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `ReportSection/Review` (`accepted`, `fixesAsked`, `capped`, `revise`, `failed`, `checkFailed`) | agent stage, decision |
| "with the reviewer's remaining notes kept beside it" | `ReportSection/Publish` (`published`) | engine write |
| "the sections are joined in outline order" | `TechnicalReport/Join` (`joined`) | engine write |
| "with an introduction and a conclusion written by the assistant" | `TechnicalReport/Frame` (`framed`, `revise`, `failed`, `checkFailed`) | agent stage |
| "under the title" / "Remaining reviewer notes are listed in an appendix." | `TechnicalReport/Assemble` (`assembled`) | engine write |
| "The requester approves the report or asks for changes to named sections" | `TechnicalReport/Approve` (`approved`, `changesAsked`, `abandoned`) | person, decision, wait |

## Ends

| Source words | Reached from | What holds there |
|---|---|---|
| "The report ends approved" | `TechnicalReport/Approve` `approved` | End `approved`: the requester approved, and `report.md` holds the assembled report. |
| "or abandoned when the requester cancels at the outline or at the final approval." | `TechnicalReport/ReviewOutline` `abandoned`, `TechnicalReport/Approve` `abandoned` | End `abandoned`: the requester cancelled (or declined the form). `report.md` is absent if cancelled at the outline. |
| not in the source (technical) | `ProposeOutline`, `Frame`, `Write`, `Review` | `checkFailed`: the three rounds were used up without an accepted output. |
| not in the source (technical) | agent states, `Sections` | `failed`: an agent failed, or a child ended without publishing. |
| not in the source (technical) | `Sections` | `childFailed`: a child run failed. |

## Loops

| Source words | Route |
|---|---|
| "the assistant revises it until it is approved" | `ReviewOutline` `outlineSentBack` → `ProposeOutline` |
| "After two rounds of fixes the section is accepted as it is" | `Review` `fixesAsked` → `Write` (at most two); then `capped` → `Publish` |
| "only those sections go through step 3 again before the report is assembled again" | `Approve` `changesAsked` → `Sections` (others skipped by `redo`) → `Join` → `Frame` → `Assemble` → `Approve` |
| not in the source | `GiveBrief` `briefDeclined` → `GiveBrief` (the brief is asked again) |
| not in the source | `ProposeOutline`, `Frame`, `Write`, `Review` `revise` → same state (an output that fails its rule is retried) |

## Sentences left out

| Source words | Why |
|---|---|
| "# Writing a technical report" | Title, not a step. |

## Cast

| Role | States |
|---|---|
| requester | `GiveBrief`, `ReviewOutline`, `Approve` |
| assistant | `ProposeOutline`, `Frame` |
| writer | `ReportSection/Write` |
| reviewer | `ReportSection/Review` |

## Goals

Root outcome: "The report is approved by the requester, or abandoned because the requester cancelled at the outline or at the final approval."

- The report is approved by the requester: produced by `Approve`; holds at end `approved`.
- The requester cancelled at the outline: produced by `ReviewOutline`; holds at end `abandoned`.
- The requester cancelled at the final approval: produced by `Approve`; holds at end `abandoned`.
- No outcome fact is established at end `checkFailed` (rounds used up).
- No outcome fact is established at end `failed` (an agent or a section failed).
- No outcome fact is established at end `childFailed` (a section's run failed).
