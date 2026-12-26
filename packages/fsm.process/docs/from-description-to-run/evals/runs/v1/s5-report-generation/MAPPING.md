# MAPPING

## Stages

| source | state | kind |
| --- | --- | --- |
| "A requester asks for a technical report on a subject." | `TechnicalReport/Brief` | the opening request: it starts the run and is served by the brief form |
| "The requester gives the subject, the audience, and up to eight questions the report must answer." | `TechnicalReport/Brief` | a person's step, re-asked until subject and audience are not blank and there are one to `maxQuestions` (8) questions |
| "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)." | `TechnicalReport/Outline` (in `TechnicalReport/Outlining`) | agent work, checked, at most 3 tries |
| "The requester approves the outline or sends it back with comments" | `TechnicalReport/ApproveOutline` | a person's decision with text |
| "the assistant revises it until it is approved." | `TechnicalReport/Outline` | loop from `ApproveOutline` `sendBack`, unbounded, with the comments |
| "Every section is written at the same time, each by its own writer (an AI agent)." | `TechnicalReport/WriteSections`, child `WriteSection/WriteSection` | a parallel group: one child per section, then a join |
| "A section is first drafted" | `WriteSection/DraftSection` | agent work, checked, at most 3 tries |
| "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `WriteSection/ReviewSection` | agent decision, checked, at most 3 tries |
| "and the writer revises." | `WriteSection/DraftSection` | loop from `ReviewSection` `sendBack` |
| "After two rounds of fixes the section is accepted as it is" | `WriteSection/ReviewSection` | a decision from data (`acceptedAsIs`, `maxFixRounds` = 2) |
| "with the reviewer's remaining notes kept beside it." | `WriteSection/PublishSection` | code: writes `sections/<id>.md` and `sections/<id>.notes.md` to shared data |
| "When every section is accepted" | `TechnicalReport/WriteSections` | a join (`sectionsAccepted`) |
| "the sections are joined in outline order under the title" | `TechnicalReport/JoinSections` (in `TechnicalReport/Assembly`), `TechnicalReport/ComposeReport` | code: `JoinSections` joins the sections into `body.md`, `ComposeReport` puts the title over them |
| "with an introduction and a conclusion written by the assistant." | `TechnicalReport/Assemble` | agent work, checked, at most 3 tries |
| "Remaining reviewer notes are listed in an appendix." | `TechnicalReport/ComposeReport` | code: writes `report.md`, with an appendix when notes remain |
| "The requester approves the report or asks for changes to named sections" | `TechnicalReport/ApproveReport` | a person's decision with text |
| "only those sections go through step 3 again before the report is assembled again." | `TechnicalReport/WriteSections`, then `JoinSections`, `Assemble`, `ComposeReport` | loop: named sections are rewritten with their comment and current text, the others are skipped |
| "The report ends approved" | end `approved` | from `ApproveReport` |
| "or abandoned when the requester cancels at the outline or at the final approval." | end `abandoned` | from `ApproveOutline`, `ApproveReport` (and `Brief`, assumed) |

## Ends, "otherwise", loops, outside resources, conflicts

| row | route |
| --- | --- |
| end `approved` (source: the requester approved `report.md`) | only route in: `ApproveReport` `approved` |
| end `abandoned` (source: the requester cancelled; the status names where) | `Brief`, `ApproveOutline`, `ApproveReport` `abandoned`, each setting `cancelledAt` to `brief`, `outline` or `finalApproval` |
| end `sectionAccepted` of `WriteSection` (the section's text is kept, accepted by the reviewer or after two rounds of fixes, notes beside it) | `ReviewSection` `accepted` or `acceptedAsIs`, then `PublishSection` `sectionAccepted` |
| end `checkFailed` (engine) | `Outline`, `Assemble`, `DraftSection` or `ReviewSection`: the third failed check |
| end `failed` (engine) | an agent state's work failed (`Outline`, `Assemble`, `DraftSection`, `ReviewSection`) |
| end `timedOut` (engine) | an agent state ran longer than 20 minutes |
| end `childFailed` (engine) | `WriteSections` `childFailed`: a `WriteSection` child ended other than `sectionAccepted` |
| done when `brief` holds subject, audience and one to eight questions | `Brief` `briefed`; otherwise the form is asked again with what is missing |
| done when `outline.json` has a title and one section per question, each with heading and two or three bullets | `Outline` `proposed`; otherwise `revise` back to `Outline`, then `checkFailed` |
| done when `section.md` holds the text, changed when a change or fix was asked | `DraftSection` `drafted`; otherwise `revise`, then `checkFailed` |
| done when the section is judged | `ReviewSection` `accepted`, `sendBack` or `acceptedAsIs`; otherwise (no verdict, or `sendBack` with no fixes) `revise`, then `checkFailed` |
| done when `introduction.md` and `conclusion.md` are not blank | `Assemble` `written`; otherwise `revise`, then `checkFailed` |
| done when `body.md`, then `report.md`, is written | `JoinSections` `joined`, `ComposeReport` `assembled` |
| otherwise at `ApproveOutline`: send back with no comment | the form is asked again |
| otherwise at `ApproveReport`: changes that do not name a section of the outline as `<id>: <what to change>` | the form is asked again |
| the requester declines a form | `abandoned` |
| loop outline revision: `ApproveOutline` to `Outline` | unbounded, as the source says "until it is approved" |
| loop fixes: `ReviewSection` to `DraftSection` | `maxFixRounds` = 2 rounds, then one last review, then `acceptedAsIs` |
| loop changes: `ApproveReport` to `WriteSections` | unbounded: the source sets no limit |
| loop retries: `revise` on `Outline`, `Assemble`, `DraftSection`, `ReviewSection` | bounded at 3 tries, then `checkFailed` |
| outside resources | none, so no fake; the agents are stood in for by `processes/*/scripted/` in scripted runs |
| conflicts | none found in the source |

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `TechnicalReport`) | `Brief`, `ApproveOutline`, `ApproveReport` | `briefed`, `abandoned`, `outlineApproved`, `sendBack` (`ApproveOutline`), `approved`, `changesAsked` |
| assistant | `Outline`, `Assemble` | (its output is judged by the check) |
| section writer | `DraftSection` | (its output is judged by the check) |
| reviewer | `ReviewSection` | `accepted`, `sendBack` (`ReviewSection`) |
| (check, decision, clock) | `Outline`, `Assemble`, `DraftSection`, `ReviewSection` | `proposed`, `written`, `drafted`, `acceptedAsIs`, `revise`, `checkFailed`, `timedOut` |
| (handler, join) | `Outline`, `Assemble`, `DraftSection`, `ReviewSection`, `WriteSections`, `JoinSections`, `ComposeReport`, `PublishSection` | `failed`, `sectionsAccepted`, `childFailed`, `joined`, `assembled`, `sectionAccepted` |

## Goals

- `TechnicalReport/TechnicalReport`, "the requester approved `report.md`" (end `approved`): `ApproveReport`.
- `TechnicalReport/TechnicalReport`, "or the requester cancelled and the report was abandoned" (end `abandoned`): `Brief`, `ApproveOutline`, `ApproveReport`.
- `TechnicalReport` when neither fact holds: end `checkFailed` (`Outline`, `Assemble`), `failed` and `timedOut` (`Outline`, `Assemble`), `childFailed` (`WriteSections`).
- `TechnicalReport/Outlining`, "the requester approved `outline.json`, or cancelled": `Outline` writes it, `ApproveOutline` decides.
- `TechnicalReport/Assembly`, "`report.md` holds the title, an introduction, every section in outline order, a conclusion": `ComposeReport`, from `body.md` (`JoinSections`) and `introduction.md`, `conclusion.md` (`Assemble`).
- `TechnicalReport/Assembly`, "any remaining reviewer notes in an appendix": `ComposeReport`, from the notes `PublishSection` shared.
- `WriteSection/WriteSection`, "the section's accepted text is in the shared data": `DraftSection` (the text), `ReviewSection` (the acceptance), `PublishSection` (the write).
- `WriteSection/WriteSection`, "with any remaining reviewer notes beside it": `ReviewSection` (`acceptedAsIs` keeps them), `PublishSection`.
