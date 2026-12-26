# Analysis: Writing a technical report

Source: `source.md` ("Writing a technical report"), five numbered steps and one closing sentence on the ends. Items marked (engine) or (assumed) are not in the source's words.

## Cast

| Role | What it does | Source | Notes |
|---|---|---|---|
| requester | Asks for the report, gives the brief, decides on the outline, decides on the report, may cancel | "A requester asks for a technical report on a subject"; "The requester approves the outline or sends it back with comments"; "The requester approves the report or asks for changes to named sections"; "the requester cancels" | starts the run; a person |
| assistant | Proposes and revises the outline; writes the introduction and the conclusion and assembles the report | "The assistant proposes an outline"; "the assistant revises it until it is approved"; "an introduction and a conclusion written by the assistant" | an agent |
| writer | Drafts one section and revises it on the reviewer's list | "each by its own writer (an AI agent)"; "the writer revises" | an agent, one per section |
| reviewer | Checks one section; accepts it or lists what to fix | "checked by a reviewer (another AI agent)"; "either accepts it or lists what to fix" | an agent, separate from the writer ("another"); only it sends `accepted` or `fixesAsked` |

Out of run: none. The run waits for nobody but the requester, and no end is handed to anyone else.

## Data

| Entity / value | Fields | Written by | Read by | Source |
|---|---|---|---|---|
| brief | `subject`, `audience`, `questions` (1 to 8) | requester (Brief) | assistant (outline, introduction, conclusion); writer and reviewer (`audience`) | "the subject, the audience, and up to eight questions the report must answer" |
| outline | `title`; `sections[]`, one per question, in order: `heading`, `bullets` (2 or 3), the question it answers | assistant (ProposeOutline) | requester (ApproveOutline); the fan-out; writer; reviewer; Assemble (title and order) | "a title and one section per question (each section with a heading and two or three bullet points of what it will say)" |
| outline comments | text, required on a send-back | requester (ApproveOutline) | assistant (ProposeOutline, later visits) | "sends it back with comments" |
| section text | one file per section | its writer (WriteSection) | its reviewer; Assemble; its writer again when revising | "A section is first drafted" |
| review of a section | verdict (accepted or not), notes: what to fix | reviewer (ReviewSection) | writer (revision); the rounds rule | "either accepts it or lists what to fix" |
| fix rounds | count of revisions made on the reviewer's list, per section and per pass through step 3 | (engine) the section's process | the rounds rule in ReviewSection | "After two rounds of fixes" |
| remaining notes | the last review's notes for a section accepted as it is; empty when the reviewer accepted; a new pass replaces the old notes, also with none (answer q2) | (engine) the section's process, from the last review | Assemble (appendix) | "with the reviewer's remaining notes kept beside it" |
| report | title, introduction, sections in outline order, conclusion, appendix of remaining notes | assistant (introduction, conclusion) and code (the join), in Assemble | requester (ApproveReport) | "joined in outline order under the title, with an introduction and a conclusion"; "Remaining reviewer notes are listed in an appendix" |
| changes asked | the named sections, and for each what to change | requester (ApproveReport) | WriteSections (which sections to run); those sections' writers and reviewers | "asks for changes to named sections" |

## Outside

None. The source names no repository, tracker, email, URL or other outside system. The outline, the sections and the report are files of the run.

## States

Main process:

| State | Kind | Role | Source's words | Events → where |
|---|---|---|---|---|
| Brief | person's step (form) | requester | "The requester gives the subject, the audience, and up to eight questions the report must answer." | `briefGiven` → ProposeOutline; `cancelled` (declined) → end `abandoned` (answer q1) |
| ProposeOutline | agent work | assistant | "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)"; "the assistant revises it until it is approved" | `outlineProposed` → ApproveOutline; (engine) `failed` → end `failed` |
| ApproveOutline | person's step (decision form) | requester | "The requester approves the outline or sends it back with comments"; "the requester cancels at the outline" | `approved` → WriteSections (every section); `sentBack` → ProposeOutline; `cancelled` (also a declined form) → end `abandoned` |
| WriteSections | parallel per-item work, one child process per section | writer, reviewer | "Every section is written at the same time, each by its own writer (an AI agent)."; "When every section is accepted" | `sectionsAccepted` (every section started in this pass is accepted) → Assemble; (engine) `childFailed` → end `childFailed` (answer q3), nothing assembled |
| Assemble | agent work (introduction and conclusion, written anew at each assembly, answer q4), then code (join under the title approved in the outline, appendix) | assistant | "the sections are joined in outline order under the title, with an introduction and a conclusion written by the assistant. Remaining reviewer notes are listed in an appendix." | `assembled` → ApproveReport; (engine) `failed` → end `failed` |
| ApproveReport | person's step (decision form) | requester | "The requester approves the report or asks for changes to named sections"; "the requester cancels ... at the final approval" | `approved` → end `approved`; `changesAsked` → WriteSections (only the named sections; only sections of the outline can be named, not the title, introduction or conclusion, answer q4); `cancelled` (also a declined form) → end `abandoned` |

Section process, one run per section (the child of WriteSections). It is given the section's heading, bullets and question, the subject, the audience and, on a requested change, its current text and what the requester asked:

| State | Kind | Role | Source's words | Events → where |
|---|---|---|---|---|
| WriteSection | agent work (draft on the first visit, revision on later ones; on a requested change the first visit revises the current text on the requester's comments, answer q2) | writer | "A section is first drafted"; "the writer revises" | `written` → ReviewSection; (engine) `failed` → child end `failed` |
| ReviewSection | agent work, its verdict and the round count read by the trigger; on a requested change it also checks that the requester's comments were addressed (answer q2) | reviewer | "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix"; "After two rounds of fixes the section is accepted as it is" | `accepted` (reviewer) → child end `accepted`, no remaining notes; `fixesAsked` (reviewer; fewer than 2 rounds of fixes made) → WriteSection; `roundsSpent` (the rule; fixes still listed and 2 rounds made) → child end `accepted`, notes kept; (engine) `failed` → child end `failed` |

## Ends

| End | What must hold | Source |
|---|---|---|
| `approved` | The requester approved the assembled report. The report has the title, an introduction, one section per question in outline order, a conclusion and, when any notes remain, the appendix listing them. | "The report ends approved" |
| `abandoned` | The requester cancelled at ApproveOutline or ApproveReport (or declined the Brief, answer q1). No report is approved; what was written is left as it is. | "abandoned when the requester cancels at the outline or at the final approval" |
| `failed` (engine) | An agent of the main process (ProposeOutline, Assemble) failed. | not in the source |
| `childFailed` (engine) | A section's process failed, so not every section can be accepted: no report is assembled with a section missing, and the failed section is neither skipped nor treated as accepted. This is a failure of the run, distinct from `abandoned` (answer q3). | not in the source; answer q3, from "When every section is accepted" |
| section: `accepted` | The section's text exists and either the reviewer accepted it, or two rounds of fixes were made and the last review's notes are kept beside it. | "accepts it"; "accepted as it is, with the reviewer's remaining notes kept beside it" |
| section: `failed` (engine) | The writer or the reviewer failed. | not in the source |

`timedOut`: the source gives no time limit, so route it only if the Designer sets one on an agent.

## Loops

| Loop | Repeats | Bound, or who ends it | Source |
|---|---|---|---|
| Outline revision | ApproveOutline `sentBack` → ProposeOutline | No count: the requester ends it by approving or cancelling | "the assistant revises it until it is approved" |
| Section fixes | ReviewSection `fixesAsked` → WriteSection | 2 rounds of fixes per pass: at most 3 writings (draft and 2 revisions) and 3 reviews (G4). A requested change starts a new pass with the count at 0 (answer q2) | "After two rounds of fixes the section is accepted as it is" |
| Requested changes | ApproveReport `changesAsked` → WriteSections → Assemble → ApproveReport | No count: the requester ends it by approving or cancelling | "only those sections go through step 3 again before the report is assembled again" |

## Waits

No deadline, timer or outside reply is named. The three requester steps (Brief, ApproveOutline, ApproveReport) wait without limit. WriteSections waits for every section it started: "When every section is accepted".

## Gaps

No question is open: q1 to q4 are settled in `## Answers`.

Settled by the source or without effect on a route:

- **G4. Whether a review follows the second round of fixes.** "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes": notes can only be *remaining* if the reviewer checked the second revision. So the third review runs; if it still lists fixes, the section is accepted with those notes.
- **G5. "Accepted" two ways.** "the reviewer either accepts it or lists what to fix" against "After two rounds of fixes the section is accepted as it is". The second is more specific and wins once two rounds are made. Both count as accepted for "When every section is accepted".
- **G6. Fewest questions.** "up to eight" gives no minimum. With "one section per question", a report needs at least one: the Brief takes 1 to 8 questions and asks again on 0 or more than 8. Subject and audience are required.
- **G7. Send-back without comments.** "sends it back with comments": the comments are required, and the form asks again without them.
- **G8. Changes without a known section.** "asks for changes to named sections": at least one section of the outline must be named, with what to change; otherwise the form asks again.
- **G9. The outline's sections stay one per question.** Comments may change headings, bullets, title and order, but not the "one section per question" rule; ProposeOutline's check holds on every revision.
- **G10. What a changed section is checked against.** The source names "its bullet points and the audience". On a requested change the reviewer also checks the requester's comments (settled by answer q2).
- **G11. Sections not named.** "only those sections go through step 3 again": the others keep their text and remaining notes, and go into the next assembly unchanged.
- **G12. No remaining notes.** The appendix is left out when no section has any.

Out of scope: none. No sentence exists only for the source's own runtime.

## Answers

- **q1** (owner): declining the brief ends the run `abandoned`; without a brief there is nothing to write, and it is the only unapproved ending the process has. Decides Brief `cancelled` → `abandoned`.
- **q2** (owner): the writer revises the current text using the requester's comments; the reviewer then checks it, including that those comments were addressed, with up to two new rounds of fixes. The section's new remaining notes, if any, replace its old ones. Decides WriteSection's first visit on a requested change, ReviewSection's checks, the bound of the section fixes loop and the remaining notes.
- **q3** (owner): when a section's writer or reviewer breaks down the run ends as failed, distinct from `abandoned`; no report is assembled with a section missing, and the section is not skipped or treated as accepted. Retrying the agent first is allowed, not required. Decides WriteSections `childFailed` → `childFailed` (the engine's failed end for a child).
- **q4** (owner): changes can be asked only to the outline's sections. The introduction and the conclusion are written anew at each assembly; the title stays as approved in the outline. Decides what ApproveReport `changesAsked` can name, and what Assemble writes each time.
