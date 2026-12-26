# Mapping: source to chart

States are named `Process/State`. `PlanReport` and `WriteReport` are composite states of `TechnicalReport`; their children are written `TechnicalReport/<State>`, with the composite noted in the kind.

## Stages, decisions, people, waits, parallel groups

| Source's words | State | Kind |
|---|---|---|
| "A requester asks for a technical report on a subject." | `TechnicalReport/PlanReport` | composite stage |
| "The requester gives the subject, the audience, and up to eight questions the report must answer." | `TechnicalReport/AskBrief` | person (form, wait); in PlanReport; limit is `maxQuestions`, default 8 |
| "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)." | `TechnicalReport/DraftOutline` | agent stage; in PlanReport |
| "The requester approves the outline or sends it back with comments" | `TechnicalReport/ApproveOutline` | person, decision, wait; in PlanReport |
| "the assistant revises it until it is approved." | `TechnicalReport/DraftOutline` | loop back from `ApproveOutline:sentBack` |
| "Every section is written at the same time, each by its own writer (an AI agent)." | `TechnicalReport/Sections` | parallel group (one `ReportSection` child per section); in WriteReport |
| "A section is first drafted" | `ReportSection/Draft` | agent stage (writer) |
| "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix, and the writer revises." | `ReportSection/Review` | agent decision (reviewer) |
| "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it." | `ReportSection/Review` (`capped`), `ReportSection/Publish` | bounded loop (`maxFixRounds`, default 2), then code stage |
| "When every section is accepted" | `TechnicalReport/Sections` (`written`) | join |
| "the sections are joined in outline order under the title" | `TechnicalReport/Collect`, `TechnicalReport/Assemble` | code stages |
| "with an introduction and a conclusion written by the assistant." | `TechnicalReport/Frame` | agent stage |
| "Remaining reviewer notes are listed in an appendix." | `TechnicalReport/Collect`, `TechnicalReport/Assemble` | code stages |
| "The requester approves the report or asks for changes to named sections" | `TechnicalReport/Approve` | person, decision, wait |
| "only those sections go through step 3 again before the report is assembled again." | `TechnicalReport/Sections` | loop; unnamed sections are skipped (`skipIf`) |

## Ends

| End | Source's words | Reached from | What holds there |
|---|---|---|---|
| `approved` | "The report ends approved" | `TechnicalReport/Approve` (`approved`) | `report.md` holds the title, introduction, sections in outline order, conclusion and appendix, and the requester approved that version |
| `abandoned` | "abandoned when the requester cancels at the outline or at the final approval." | `TechnicalReport/ApproveOutline`, `TechnicalReport/Approve` (`abandoned`) | The requester cancelled, declined the request, or let it expire. `TechnicalReport/AskBrief` also has this end on a declined or expired brief (not in the source) |
| `checkFailed` | not in the source | `DraftOutline`, `Frame`, `Sections`; `ReportSection/Draft`, `ReportSection/Review` | A stage's check could not be satisfied within its rounds, or a section did not publish |
| `failed` | not in the source | agent stages and `Sections` routes; `ReportSection/Draft`, `ReportSection/Review` | A stage failed |

## Loops

| Source's words | Loop | Bound |
|---|---|---|
| "the assistant revises it until it is approved." | `ApproveOutline:sentBack` → `DraftOutline` | the requester's decision |
| "After two rounds of fixes" | `Review:fixRequested` → `Draft` | `maxFixRounds` |
| "asks for changes to named sections; only those sections go through step 3 again" | `Approve:changesRequested` → `Sections` → `Collect` → `Frame` → `Assemble` → `Approve` | the requester's decision |
| not in the source | `Approve:reask` → `Approve`, and the other re-asks of an invalid answer | until the answer is valid |
| not in the source | `revise` self-loops on `DraftOutline`, `Frame`, `Draft`, `Review` | 3 rounds on each, then `checkFailed` |

## Sentences left out

| Sentence | Why |
|---|---|
| "# Writing a technical report" | Title of the document; not a step. |

No other sentence of the source is left out.

## Cast

| Role | States |
|---|---|
| requester (person) | `TechnicalReport/AskBrief`, `TechnicalReport/ApproveOutline`, `TechnicalReport/Approve` |
| assistant (agent) | `TechnicalReport/DraftOutline`, `TechnicalReport/Frame` |
| writer (agent) | `ReportSection/Draft` |
| reviewer (agent) | `ReportSection/Review` |
| code (no role) | `TechnicalReport/Collect`, `TechnicalReport/Assemble`, `ReportSection/Publish` |

## Goals

Root outcome: "The report is approved by the requester, or abandoned because the requester cancelled at the outline or at the final approval."

- The report is approved by the requester: produced by `TechnicalReport/Approve`; holds at end `approved`.
- The requester cancelled at the outline: produced by `TechnicalReport/ApproveOutline`; holds at end `abandoned`.
- The requester cancelled at the final approval: produced by `TechnicalReport/Approve`; holds at end `abandoned`.
