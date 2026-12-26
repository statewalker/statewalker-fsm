# MAPPING: Writing a technical report

Two processes: `Report` (the requester's run) and `Section` (one child per section). Every leaf's events are a table in the chart; there is no trigger or handler code. "(engine)" marks what the source does not name.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The requester gives the subject, the audience, and up to eight questions the report must answer." | `Report/Brief` | a person's step, re-asked until it has a subject, an audience and one to eight questions |
| "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)." | `Report/Outline/ProposeOutline` | agent work, checked, bounded |
| "The requester approves the outline or sends it back with comments" | `Report/Outline/ApproveOutline` | a person's choice with text |
| "the assistant revises it until it is approved" | `Report/Outline` (the loop `sentBack`), `ProposeOutline`'s later visits | a loop a person ends |
| "Every section is written at the same time, each by its own writer (an AI agent)." | `Report/WriteSections`, child `Section` | per-item children, a join |
| "A section is first drafted" | `Section/WriteSection`, first visit | agent work, checked, bounded |
| "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `Section/ReviewSection` | agent work, its verdict read by the table |
| "and the writer revises" | `Section/WriteSection`, later visits | agent work |
| "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it." | `Section/ReviewSection` (`roundsSpent`), `Section/KeepSection` | a rule on the count of rounds; a write to the shared data (`sections/<id>.md`, `notes/<id>.md`) |
| "When every section is accepted" | `Report/WriteSections` (`sectionsAccepted`) | the join |
| "the sections are joined in outline order under the title" | `Report/Assemble/JoinSections`, `ComposeReport` | writes declared in the chart |
| "with an introduction and a conclusion written by the assistant" | `Report/Assemble/Introduce` | agent work, checked, bounded |
| "Remaining reviewer notes are listed in an appendix." | `Report/Assemble/ComposeReport` | a write; no appendix when no note remains |
| "The requester approves the report or asks for changes to named sections" | `Report/ApproveReport` | a person's choice with text |
| "only those sections go through step 3 again before the report is assembled again" | `Report/WriteSections`, later visits (`skipIf`), then `Assemble` | per-item children for the named sections only |

"A requester asks for a technical report on a subject." is the start of the run; the subject is given in `Brief`, so the process has no start parameter.

The root's five states are the source's five steps. `Outline` groups the proposal and the approval that share the comments; `Assemble` groups the join, the introduction and conclusion, and the composition that share their files. In `Section` the whole process is the review loop, so it has no composite.

## Contents and their carriers

| required content | carried by | checked by |
| --- | --- | --- |
| the subject, the audience, the questions | `brief`; `subject` and `audience` are parameters of `Section` | `Brief`'s form and rule |
| a title, one section per question, a heading, two or three bullets | `ProposeOutline`'s prompt, `outline` | `outlineProposed`'s rule: each question of the brief has its section, ids 1, 2… in order, two or three bullets |
| the comments on the outline | `comments`, an input of `ProposeOutline` | `sentBack`'s rule refuses a send-back without comments |
| the bullet points and the audience a section is checked against | parameters `bullets`, `audience`, inputs of `WriteSection` and `ReviewSection` | the reviewer's verdict; the prompt's checks 1 and 2 |
| what to fix | `notes`, an input of `WriteSection`, and the send-back's reason | `fixesAsked`'s rule: at least one note |
| the current text and the requester's words, on a requested change | parameters `currentText`, `request` | the reviewer's prompt, check 3; `written`'s rule: the text changed |
| the title, the introduction, the sections in outline order, the conclusion, the appendix | `ComposeReport`'s write | written by the engine from checked files |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| no question, more than eight, or a blank subject or audience | `Brief` asked again (`reask`) |
| the requester declines the brief | `abandoned` (the owner's answer q1) |
| a send-back without comments | `ApproveOutline` asked again (`reask`) |
| "sends it back with comments" | `sentBack` to `ProposeOutline`; no count, the requester ends it by approving or cancelling |
| "asks for changes to named sections", one of them not a section of the outline, or no change said | `ApproveReport` asked again (`reask`); the title, the introduction and the conclusion cannot be named (q4) |
| changes asked | `changesAsked` to `WriteSections`, `Assemble`, `ApproveReport`; no count, the requester ends it |
| the reviewer lists fixes, fewer than two rounds made | `fixesAsked` to `WriteSection` |
| the reviewer lists fixes, two rounds made | `roundsSpent` to `KeepSection`, the notes kept: at most three texts and three reviews per pass |
| a requested change | a new `Section` run: its rounds start at 0, its remaining notes replace the old ones, also with none (q2) |
| sections not named | not spawned: their text and their notes stay and go into the next assembly |
| an agent's output breaks its form (engine) | `revise` back to the same state; `failed` after the third try; not counted as a round of fixes |
| the outline's or the assembly's agent fails (engine) | `failed` end of `Report` |
| a section's writer or reviewer fails (engine) | `Section` ends `failed`, `Report` ends `childFailed`: no report with a section missing (q3) |
| "The report ends approved" | `approved` |
| "or abandoned when the requester cancels at the outline or at the final approval" | `abandoned`, from `ApproveOutline` and `ApproveReport`: the choice `cancel`, or the form declined |

Outside resources: none, so `fixtures/` does not exist. Waits: the source names no deadline; the forms wait without limit.

## Two sentences on one case

| case | sentences | order chosen |
| --- | --- | --- |
| the reviewer still lists fixes after the second round | "the reviewer either accepts it or lists what to fix, and the writer revises" and "After two rounds of fixes the section is accepted as it is" | the second, more specific: the second revision is reviewed once more, and what that review lists are the remaining notes |
| a comment asks for more or fewer sections than questions | "one section per question" and "sends it back with comments; the assistant revises it" | one section per question stays: comments change the title, headings, bullets and order |

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run) | `Brief`, `ApproveOutline`, `ApproveReport` | `briefGiven`, `outlineApproved`, `sentBack`, `approved`, `changesAsked`, `abandoned` |
| assistant | `ProposeOutline`, `JoinSections`, `Introduce`, `ComposeReport` | `outlineProposed`, `framed` |
| writer | `WriteSections`, `WriteSection`, `KeepSection` | `written` |
| reviewer | `WriteSections`, `ReviewSection` | `accepted` (`ReviewSection`), `fixesAsked` |
| (check) | `ProposeOutline`, `Introduce`, `WriteSection`, `ReviewSection` | `roundsSpent`, `revise`, `failed` (engine) |
| (handler) | `JoinSections`, `ComposeReport`, `KeepSection` | `sectionsJoined`, `assembled`, `accepted` (`KeepSection`) |
| (join) | `WriteSections` | `sectionsAccepted`, `childFailed` (engine) |

## Goals

- `Report`'s outcome "report.md is approved by the requester" (`approved`): `ApproveReport`; "the title" and "one section per question": `ProposeOutline`; "in outline order": `JoinSections`; "an introduction", "a conclusion": `Introduce`; "an appendix of the remaining reviewer notes": `KeepSection` (the notes) and `ComposeReport` (the list); "the requester abandoned the report" (`abandoned`): `Brief`, `ApproveOutline`, `ApproveReport`; an agent of the assistant failed (`failed`): `ProposeOutline`, `Introduce`; a section failed (`childFailed`): `WriteSections`.
- `Outline`'s outcome "a title and one section per question, each with a heading and two or three bullet points": `ProposeOutline`; "approved by the requester", "the requester cancelled": `ApproveOutline`.
- `Assemble`'s outcome "every section in outline order": `JoinSections`; "an introduction", "a conclusion": `Introduce`; "the outline's title", "an appendix listing them by section": `ComposeReport`.
- `Section`'s outcome "accepted by the reviewer" and "as it is after two rounds of fixes" (`accepted`): `ReviewSection`; "holds its text": `WriteSection`, `KeepSection`; "the reviewer's remaining notes": `ReviewSection`, `KeepSection`; the writer or the reviewer failed (`failed`): `WriteSection`, `ReviewSection`.
- Actions the source assigns: "proposes an outline", "revises it": `ProposeOutline`, assistant; "approves the outline or sends it back": `ApproveOutline`, requester; "drafted", "revises": `WriteSection`, writer; "checked by a reviewer": `ReviewSection`, reviewer; "an introduction and a conclusion written by the assistant": `Introduce`, assistant; "approves the report or asks for changes": `ApproveReport`, requester.
