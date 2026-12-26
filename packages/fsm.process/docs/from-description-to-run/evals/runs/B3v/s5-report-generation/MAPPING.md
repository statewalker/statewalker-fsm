# MAPPING

Source: `source.md`, "Writing a technical report". Two processes: `TechnicalReport` (the root) and
`SectionWriting` (its child, one per section).

## Stages

| source | state | kind |
| --- | --- | --- |
| "A requester asks for a technical report on a subject." / "The requester gives the subject, the audience, and up to eight questions the report must answer." | `TechnicalReport/Brief` | a person's step, asked again until it has a subject, an audience and one to eight questions (`constants.maxQuestions`) |
| "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)." | `Outlining/ProposeOutline` | agent work, checked, bounded |
| "The requester approves the outline or sends it back with comments" | `Outlining/ApproveOutline` | a person's choice with text; comments are needed to send it back |
| (engine) the two states of step 2, which share the requester's comments | `Outlining` | composite: cell `outlineComments`, results `title` and `sections` |
| "Every section is written at the same time, each by its own writer (an AI agent)." | `TechnicalReport/Sections`, child `SectionWriting` | per-item children, a join |
| "A section is first drafted" / "and the writer revises" | `SectionWriting/WriteSection` | agent work, checked, bounded; the state is one for both, told apart by its inputs `notes` and `change` |
| "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `SectionWriting/ReviewSection` | agent work, checked, bounded |
| "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it." | `ReviewSection` (`acceptedAsIs`), `SectionWriting/Publish` | a bound read by the check (`constants.maxFixRounds`), then code writing `sections/<id>.md` and `notes/<id>.md` side by side in the run's shared data |
| "When every section is accepted" | `Sections` (`written`) | the join |
| "the sections are joined in outline order" | `Assembling/JoinSections` | code: `body.md` |
| "with an introduction and a conclusion written by the assistant" | `Assembling/WriteFrame` | agent work, checked, bounded |
| "under the title" / "Remaining reviewer notes are listed in an appendix." | `Assembling/Compose` | code: `report.md` |
| (engine) the three states of step 4, which share the report's parts | `Assembling` | composite: cells `body.md`, `introduction.md`, `conclusion.md`, result `report.md` |
| "The requester approves the report or asks for changes to named sections" | `TechnicalReport/FinalApproval` | a person's choice with text |
| "only those sections go through step 3 again before the report is assembled again" | `Sections` (`skipIf` on `changes`), `Assembling` | per-item children for the named sections only, then the same assembly |

## Required contents

| item | carried to its writer by |
| --- | --- |
| "a title and one section per question" | `ProposeOutline`'s prompt and outcome; its rule compares `outline` with `questions`, whatever their order |
| "a heading and two or three bullet points" | the same prompt; the rule checks each section's `heading` and the number of `points` |
| "what it will say" | the prompt ("one sentence saying what the section will say"); not checkable by a rule, seen by the requester |
| the subject, the audience, a section's question and bullet points | parameters `subject`, `audience`, `heading`, `question`, `points` of `SectionWriting`, inputs of `WriteSection` and `ReviewSection` |
| the requester's comments on the outline | `outlineComments`, input of `ProposeOutline` beside the outline sent back (`sections`) |
| the reviewer's list of what to fix | `notes`, input of `WriteSection` |
| the requester's changes to a section | `changes` (`{ id, change }`), passed as the child's `change` with the section's earlier text as `previous` |
| title, introduction, sections in outline order, conclusion, appendix | `Compose`'s write, in this order; the appendix only when a section has notes left |

## Done when, otherwise, loops

| row | route |
| --- | --- |
| "up to eight questions": more than eight, none, or a blank field | `Brief` asks again (`reask`, unbounded: the requester may decline) |
| "until it is approved" | `ApproveOutline` `sentBack` to `ProposeOutline` (loop, unbounded: the source gives no bound and the requester may cancel) |
| an outline sent back without comments | `ApproveOutline` asks again (`reask`) |
| an outline that lacks a section or a part, or is left out | `ProposeOutline` `revise`; `checkFailed` on the third |
| "lists what to fix, and the writer revises" | `ReviewSection` `fix` to `WriteSection` (loop, two rounds) |
| "After two rounds of fixes": draft, review, fix, review, fix, review; when this third review still lists something, those are the remaining notes | `ReviewSection` `acceptedAsIs` to `Publish` |
| a text that is not written, is blank, has a heading of level 1 or 2, or is unchanged after a request to change it | `WriteSection` `revise`; `checkFailed` on the third |
| a verdict left out, or one that contradicts its notes (`drafted` clears the last round's `notes`, so an old `fix` is never counted again) | `ReviewSection` `revise`; `checkFailed` on the third; not counted as a round of fixes |
| an introduction or conclusion that is not written, is blank, or has a heading | `WriteFrame` `revise`; `checkFailed` on the third |
| "asks for changes to named sections" | `FinalApproval` `changesAsked` to `Sections` (loop, unbounded as above); each named section starts a new child, so it has two new rounds of fixes |
| changes that name no section of the report, or do not say what to change | `FinalApproval` asks again (`reask`) |
| a section accepted again after a change: its earlier notes | `Publish` always writes `notes/<id>.md`, blank when none remain, so the appendix lists the last review only |
| "when the requester cancels at the outline or at the final approval" | declining `ApproveOutline` or `FinalApproval`: `abandoned` |
| the requester declines the brief (the source does not say) | `abandoned`, the source's only end without a report |
| an agent gives no usable result in three tries, or cannot work (the source does not say) | engine ends `checkFailed`, `failed`, `childFailed` |

Nothing of the source is left out. No two of its sentences decide one case differently.

## Outside resources

None: the source names no system, repository or document. The agents get no web tool.

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run) | `Brief`, `ApproveOutline`, `FinalApproval` | `briefed`, `outlineApproved`, `sentBack`, `approved`, `changesAsked`, `abandoned` |
| assistant | `ProposeOutline`, `WriteFrame` | `proposed`, `framed` |
| writer | `WriteSection` | `drafted` |
| reviewer | `ReviewSection` | `accepted`, `fix` |
| (check) | `ProposeOutline`, `WriteFrame`, `WriteSection`, `ReviewSection` | `revise`, `acceptedAsIs`, `checkFailed` (`ProposeOutline`, `WriteFrame`, `WriteSection`, `ReviewSection`) |
| (join) | `Sections` | `written`, `checkFailed` (`Sections`) |
| (handler) | `JoinSections`, `Compose`, `Publish` | `joined`, `assembled`, `published` |

## Goals

`TechnicalReport`:

- "report.md is the approved report" (`approved`): `Compose` writes it, `FinalApproval` gets the requester's approval.
- "answering every question of the brief" (`approved`): `Brief` (the questions), `ProposeOutline` (one section per question), `Sections` (each section's text), `Assembling` (all of them in the report).
- "when the requester cancelled, status says at which form" (`abandoned`): `Brief`, `ApproveOutline`, `FinalApproval`.
- An agent gave no usable result in three tries (`checkFailed`): `ProposeOutline`, `Sections`, `WriteFrame`; an agent could not work (`failed`): `ProposeOutline`, `WriteFrame`; a section's agent could not work (`childFailed`): `Sections`. No approved report on these ends.

`Outlining`: "title and sections hold the outline the requester approved": `ProposeOutline` makes them, `ApproveOutline` gets the approval.

`Assembling`: "the title, the introduction, every section in outline order, the conclusion, and an appendix": `JoinSections` (the sections), `WriteFrame` (introduction, conclusion), `Compose` (the whole).

`SectionWriting`: "the section's accepted text" (`published`): `WriteSection`, `ReviewSection`, `Publish`; "the reviewer's remaining notes" (`published`): `ReviewSection`, `Publish`; no text on `checkFailed` and `failed`.

Actions the source assigns: the requester gives the brief (`Brief`), approves or sends back the outline (`ApproveOutline`), approves the report or asks for changes (`FinalApproval`); the assistant proposes and revises the outline (`ProposeOutline`) and writes the introduction and the conclusion (`WriteFrame`); each section's writer drafts and revises (`WriteSection`); its reviewer checks (`ReviewSection`).
