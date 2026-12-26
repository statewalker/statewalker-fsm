# MAPPING: writing a technical report

Processes: `TechnicalReport` (the run) and its child `WriteSection` (one per section to write). The owner's answers q1 to q3 are the analysis's.

## Stages

| source | state | kind |
| --- | --- | --- |
| "A requester asks for a technical report on a subject." | the run's start; `Brief` | the requester starts the run; no start parameter |
| "The requester gives the subject, the audience, and up to eight questions the report must answer." | `Brief` | a person's step, asked again until it has a subject, an audience and one to eight questions |
| "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)" | `ProposeOutline` | agent work, checked: one section per question, a heading, two or three points |
| "The requester approves the outline or sends it back with comments" | `ApproveOutline` | a person's step; comments required for a send-back |
| "the assistant revises it until it is approved" | `ProposeOutline` again | agent work, from the current outline and `outlineComments` |
| "Every section is written at the same time, each by its own writer (an AI agent)." | `WriteSections`, child `WriteSection` | per-item work in parallel, a join |
| "A section is first drafted" | `DraftSection` | agent work |
| "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `CheckSection` | agent work (review) |
| "and the writer revises" | `ReviseSection` | agent work, checked: the text changed |
| "After two rounds of fixes the section is accepted as it is" | `DecideRound` | a decision: fix rounds made, against two |
| "with the reviewer's remaining notes kept beside it" | `PublishSection` | code: `notes/<id>.md` beside `sections/<id>.md` in the shared data |
| (engine) a child gives its parent only its end, so its text goes through the shared data | `PublishSection` | code, serves "When every section is accepted, the sections are joined" |
| "When every section is accepted" | `WriteSections` | the join: every child ended `accepted` or `acceptedAsIs` |
| "the sections are joined in outline order under the title" | `JoinSections`, `ComposeReport` (in `Assemble`) | code |
| "with an introduction and a conclusion written by the assistant" | `WriteFraming` (in `Assemble`) | agent work, again at each assembly (q3) |
| "Remaining reviewer notes are listed in an appendix." | `ComposeReport` | code; no appendix when no note remains |
| "The requester approves the report or asks for changes to named sections" | `ApproveReport` | a person's step; one line per change, `<section id>: <what to change>` |
| "only those sections go through step 3 again before the report is assembled again" | `WriteSections`, then `Assemble` | per-item work for the named sections only |
| "The report ends approved, or abandoned when the requester cancels at the outline or at the final approval." | the ends `approved`, `abandoned` | ends |

`Assemble` is a composite: its states share `body.md`, `introduction` and `conclusion`, which nothing outside it uses.

## Required contents

| item | carried by |
| --- | --- |
| brief: subject, audience, questions | the form `brief`; variables `subject`, `audience`, `questions` |
| outline: title, one section per question, heading, two or three points | the prompt and check of `ProposeOutline`; variables `title`, `sections` (each with an id from its question's number, stable over the run) |
| a section's writer and reviewer: subject, audience, question, heading, points | the child's parameters |
| a redone section: its current text, the requested change | the child's parameters `currentText`, `requestedChange` |
| report: title, introduction, sections in outline order, conclusion, appendix | the `write` of `ComposeReport` |

## Done when

| condition | checked by |
| --- | --- |
| the outline is approved | `ApproveOutline` `approved` |
| a section is accepted | `CheckSection` `accepted` (no notes), or `DecideRound` `roundsSpent` |
| every section is accepted | `WriteSections` `sectionsAccepted` |
| the report is assembled | `ComposeReport` `assembled` (`report.md` written) |
| the report is approved | `ApproveReport` `approved` |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| a brief with a blank part, no question or a ninth question | `Brief` asks again, saying why (loop, unbounded: the requester may cancel) |
| the requester declines the brief | `abandoned` (q1: the owner's choice, not in the source) |
| the outline is sent back | `ApproveOutline` `sentBack` to `ProposeOutline` (loop, unbounded: "until it is approved") |
| a send-back without comments; a change request naming no section, an unknown one, or no change | the form asks again, saying why (loop, unbounded) |
| the requester cancels, or declines the form, at the outline or the final approval | `abandoned` |
| the reviewer lists fixes, fewer than two rounds made | `DecideRound` `fixNeeded` to `ReviseSection`, then `CheckSection` again (loop, bounded: two revisions, three checks, q2) |
| the reviewer lists fixes, two rounds made | `DecideRound` `roundsSpent` to `PublishSection`, child end `acceptedAsIs`, the third check's notes kept |
| the requester asks for changes | `ApproveReport` `changesAsked` to `WriteSections`, then `Assemble` (loop, unbounded: the requester ends it); fix rounds count from 0 again |
| an agent's output breaks its check | back to the same agent with what is wrong (loop, bounded: `failed` after the third call) |
| the assistant fails | the end `failed` |
| a section's agent fails | the child ends `failed`, the run ends `childFailed`: no report is assembled with a section missing |

"When every section is accepted" beside sections with notes left: "accepted as it is" is the more specific, so both child ends count as accepted.

## Readings and departures

- "go through step 3 again": the writer reworks the current text to the requested change, rather than starting blank. A text that already holds the change goes on to the reviewer unchanged. The new text and notes replace the old; other sections keep theirs.
- The title and the introduction and conclusion cannot be named in a change request (q3); the title stays as approved.
- The analysis's one state `Assemble` is a composite of three: the sections are joined by code, so only the introduction and conclusion are the assistant's.
- No outside resource: no fixture. No sentence is out of scope.
- That a text says its points for its audience is judged by the reviewer agent; no table can check it.

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run) | `Brief`, `ApproveOutline`, `ApproveReport` | `briefGiven`, `approved`, `sentBack`, `changesAsked`, `abandoned` |
| assistant | `ProposeOutline`, `Assemble`, `WriteFraming` | `outlineProposed`, `framed` |
| writer | `WriteSections`, `DraftSection`, `ReviseSection` | `drafted`, `revised` |
| reviewer | `WriteSections`, `CheckSection` | `accepted` (`CheckSection`), `fixesListed` |
| (check) | `ProposeOutline`, `WriteFraming`, `DraftSection`, `CheckSection`, `ReviseSection` | `revise` |
| (decision) | `DecideRound`, `PublishSection` | `fixNeeded`, `roundsSpent`, `accepted` (`PublishSection`), `acceptedAsIs` |
| (handler, join) | `WriteSections`, `JoinSections`, `ComposeReport` | `sectionsAccepted`, `joined`, `assembled` |

## Goals

- `TechnicalReport`'s outcome "report.md holds the outline's title" (`approved`): `ProposeOutline` (the title), `ComposeReport`; "an introduction … a conclusion" (`approved`): `Assemble`, `WriteFraming`; "one section per question in outline order" (`approved`): `Brief` (the questions), `ProposeOutline` (one per question), `WriteSections` (the texts), `Assemble` (the order); "an appendix when reviewer notes remain" (`approved`): `Assemble`; "the requester approved it" (`approved`): `ApproveOutline`, `ApproveReport`.
- `TechnicalReport`'s outcome "the requester cancelled, and no report is approved" (`abandoned`): `Brief`, `ApproveOutline`, `ApproveReport`.
- `TechnicalReport` ended by a failure: the assistant's work (`failed`): `ProposeOutline`, `Assemble`; a section's (`childFailed`): `WriteSections`.
- `Assemble`'s outcome "every section unchanged and once in outline order": `JoinSections`; "an introduction, a conclusion": `WriteFraming`; "the title, an appendix listing each note under its section": `ComposeReport`.
- `WriteSection`'s outcome "the section's accepted text" (`accepted`, `acceptedAsIs`): `DraftSection`, `ReviseSection`, `PublishSection`; "the reviewer's remaining notes: none when accepted" (`accepted`), "those of the last check after two fix rounds" (`acceptedAsIs`): `CheckSection`, `DecideRound`, `PublishSection`; a writer's or reviewer's failure (`failed`): `DraftSection`, `CheckSection`, `ReviseSection`.
- Action "proposes an outline", "revises it": the assistant in `ProposeOutline`. "approves the outline or sends it back": the requester in `ApproveOutline`. "first drafted", "the writer revises": the writer in `DraftSection`, `ReviseSection`. "accepts it or lists what to fix": the reviewer in `CheckSection`. "introduction and a conclusion written": the assistant in `WriteFraming`. "approves the report or asks for changes": the requester in `ApproveReport`.
