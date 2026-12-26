# Analysis: Writing a technical report

Source: "Writing a technical report". Quotes are the source's words; `(engine)` marks what the source does not name but the run needs; `(q1)`… marks a rule the owner settled, listed in `## Answers`.

## Cast

| Role | Kind | What it does | Source |
|---|---|---|---|
| requester | person, **starts the run** | gives the brief; approves the outline, sends it back or cancels; approves the report, asks for changes to named sections or cancels | "A requester asks for a technical report on a subject"; "The requester gives the subject, the audience, and up to eight questions"; "The requester approves the outline or sends it back with comments"; "The requester approves the report or asks for changes to named sections" |
| assistant | AI agent | proposes and revises the outline; writes the introduction and the conclusion | "The assistant proposes an outline"; "the assistant revises it until it is approved"; "an introduction and a conclusion written by the assistant" |
| writer | AI agent, one per section | drafts its section, revises it on the reviewer's list | "each by its own writer (an AI agent)"; "the writer revises" |
| reviewer | another AI agent, never the writer | checks a section, accepts it or lists what to fix | "checked by a reviewer (another AI agent)"; "the reviewer either accepts it or lists what to fix" |

Out of run: none. The source names no one the run waits for or hands an end to besides the requester.

## Data

| Item | Fields / content | Written by | Read by | Source |
|---|---|---|---|---|
| Brief | subject; audience; questions (1 to 8) | requester (GiveBrief) | assistant (outline, introduction, conclusion); writer and reviewer (audience, the section's question) | "the subject, the audience, and up to eight questions the report must answer" |
| Outline | title; ordered sections, exactly one per question, each with a stable id, its question, a heading, 2 or 3 bullet points | assistant (ProposeOutline) | requester; WriteSections (one item per section); writer and reviewer (their section); AssembleReport (order, title) | "a title and one section per question (each section with a heading and two or three bullet points of what it will say)" |
| Outline comments | text, required on a send-back | requester (ApproveOutline) | assistant, on revising | "sends it back with comments" |
| Section text | one file per section | its writer | reviewer; AssembleReport; the writer on a revision | "Every section is written at the same time, each by its own writer" |
| Review | verdict (accepted or fixes); list of what to fix | reviewer | writer; CheckRounds; KeepNotes | "either accepts it or lists what to fix" |
| Fix rounds | number of fixes made in this pass, 0 to 2; starts at 0 on every pass of a section | ReviseSection (engine count) | CheckRounds | "After two rounds of fixes" |
| Remaining notes | per section: the last review's list; empty when the reviewer accepted | KeepNotes | AssembleReport (appendix) | "with the reviewer's remaining notes kept beside it" |
| Change requests | one or more named sections, each with the change wanted | requester (ApproveReport) | WriteSections (which sections go again); those sections' writer and reviewer | "asks for changes to named sections" |
| Report | title, introduction, sections in outline order, conclusion, appendix of remaining notes | AssembleReport | requester | "joined in outline order under the title, with an introduction and a conclusion…"; "Remaining reviewer notes are listed in an appendix" |

## Outside

None. The source names no repository, tracker, email, URL or file it refers to. The outline, sections, notes and report are the run's own files.

## States

### Main process (the report)

| State | Kind | Role | Source's words | Events → where |
|---|---|---|---|---|
| GiveBrief | person's step (form) | requester | "**Brief.** The requester gives the subject, the audience, and up to eight questions the report must answer." | `briefGiven` → ProposeOutline; `cancelled` (form declined) → end `abandoned` (q3) |
| ProposeOutline | agent work | assistant | "The assistant proposes an outline: a title and one section per question…"; "the assistant revises it until it is approved" | `outlineProposed` → ApproveOutline; `failed` / `timedOut` (engine) → end `failed` |
| ApproveOutline | person's step (form showing the outline) | requester | "The requester approves the outline or sends it back with comments" | `approved` → WriteSections (all sections); `sentBack` (comments) → ProposeOutline; `cancelled` (form declined or cancel chosen) → end `abandoned` |
| WriteSections | parallel, per-item work: one child per section to write | (join) over writer and reviewer | "Every section is written at the same time, each by its own writer (an AI agent)."; "When every section is accepted" | `sectionsAccepted` (every child ended `accepted` or `acceptedWithNotes`) → AssembleReport; `childFailed` (engine) → end `failed` (q2) |
| AssembleReport | agent work (introduction, conclusion) plus code (joining, appendix) | assistant | "the sections are joined in outline order under the title, with an introduction and a conclusion written by the assistant. Remaining reviewer notes are listed in an appendix." | `assembled` → ApproveReport; `failed` / `timedOut` (engine) → end `failed` |
| ApproveReport | person's step (form showing the report) | requester | "The requester approves the report or asks for changes to named sections" | `approved` → end `approved`; `changesAsked` (sections named, with the changes) → WriteSections (only the named sections); `cancelled` (form declined or cancel chosen) → end `abandoned` |

Facts to keep:
- ProposeOutline: section count equals question count, every section has a heading and 2 or 3 bullets. On a revision it reads the previous outline and the comments.
- WriteSections: first visit spawns every outline section; after `changesAsked`, only the named ones, the others keep their text and notes unchanged ("only those sections go through step 3 again").
- ApproveReport: only sections of the outline can be named for changes, never the introduction or the conclusion (q4).
- AssembleReport: the introduction and the conclusion are written again at every assembly (q4). It never runs with a section missing (q2).
- AssembleReport: section texts are joined unaltered and in outline order; the appendix lists every section's current remaining notes, by heading.

### Child process (one section)

| State | Kind | Role | Source's words | Events → where |
|---|---|---|---|---|
| DraftSection | agent work | writer | "A section is first drafted" | `drafted` → ReviewSection; `failed` / `timedOut` (engine) → end `failed` |
| ReviewSection | agent work | reviewer | "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `accepted` → end `accepted` (no notes); `fixesListed` → CheckRounds; `failed` / `timedOut` (engine) → end `failed` |
| CheckRounds | decision on fix rounds made, threshold 2 | (decision) | "After two rounds of fixes the section is accepted as it is" | `roundsLeft` (fewer than 2 made) → ReviseSection; `roundsUsed` (2 made) → KeepNotes |
| ReviseSection | agent work | writer | "and the writer revises" | `revised` (count + 1) → ReviewSection, also after the second fix (q1); `failed` / `timedOut` (engine) → end `failed` |
| KeepNotes | code | (handler) | "with the reviewer's remaining notes kept beside it" | `notesKept` → end `acceptedWithNotes` |

Child inputs: the section (id, question, heading, bullets), subject, audience, and, on a pass after final approval, its current text and the requester's requested change. On such a pass DraftSection rewrites the current text to carry the change, and ReviewSection also checks that the change was made.
Child outputs: section text and remaining notes (empty when `accepted`).
KeepNotes may be folded into CheckRounds' `roundsUsed` if the notes are kept as an output there.

## Ends

| End | Process | What must hold | Source |
|---|---|---|---|
| `approved` | main | the requester approved the last assembled report: title, introduction, every section accepted and in outline order, conclusion, appendix of remaining notes when there are any | "The report ends approved" |
| `abandoned` | main | the requester cancelled at the outline or at the final approval (or declined the brief, q3); no approved report; files already written stay | "or abandoned when the requester cancels at the outline or at the final approval" |
| `failed` | main (engine) | an agent failed or timed out, or a section's child failed; no report is assembled with a section missing, and there is no recovery step (q2) | not in the source; the owner's answer |
| `accepted` | child | the reviewer accepted the section; no remaining notes | "the reviewer either accepts it" |
| `acceptedWithNotes` | child | two rounds of fixes made and the last review still lists fixes; that list is kept beside the section | "accepted as it is, with the reviewer's remaining notes kept beside it" |
| `failed` | child (engine) | the writer or reviewer failed or timed out | not in the source |

## Loops

| Loop | Route | Bound |
|---|---|---|
| Outline revision | ApproveOutline `sentBack` → ProposeOutline | no count: "the assistant revises it until it is approved"; the requester ends it by approving or cancelling |
| Section fixes | ReviewSection `fixesListed` → CheckRounds → ReviseSection → ReviewSection | 2 fixes per pass ("After two rounds of fixes"), so at most 3 reviews: the third follows the second fix, and there is no third fix (q1) |
| Report changes | ApproveReport `changesAsked` → WriteSections → AssembleReport → ApproveReport | no count; the requester ends it by approving or cancelling |
| Unusable form answer | GiveBrief, ApproveOutline, ApproveReport ask again | until usable or declined; the requester ends it. Unusable: no subject, no audience, 0 or more than 8 questions; a send-back without comments; changes naming no section, or one that is not a section of the outline (q4) |

## Waits

No deadline, timer or outside reply in the source. The run waits for the requester at GiveBrief, ApproveOutline and ApproveReport without limit, and for all section children at WriteSections. Any agent timeout is an engine setting, not a rule of the process.

## Gaps

### Settled here

- **Fix rounds on a later pass.** "go through step 3 again" means the whole step, so each pass has its own two rounds of fixes; notes from the earlier pass are replaced.
- **Draft on a later pass.** "changes to named sections" implies the existing text is changed, not discarded: the writer starts from the current text and the requested change.
- **Send-back versus "one section per question".** Comments may change title, headings, bullets and order, but not the number of sections: the specific rule "one section per question" holds for every revision.
- **"Up to eight questions".** At least one is needed, as sections come from questions; more than eight is asked again.
- **Brief as form or start parameters.** Step 1 is a numbered stage in which the requester "gives" the data, so it is a form after the start; the run needs no start parameters.
- **"at the same time".** All sections (at most eight) run in parallel with no ordering or limit; assembly waits for all.
- **No remaining notes.** The appendix is left out when no section has any: "Remaining reviewer notes are listed in an appendix" has nothing to list.
- **Cancel while agents work.** The source allows a cancel only "at the outline or at the final approval", so there is none during writing or assembly.

### Out of scope

None. Every sentence of the source asks for work, a decision or an end. Delivery or publication after `approved` is not mentioned and is not modelled.

## Answers

- **q1** (owner): yes, the section is reviewed once more after the second fix. If that review finds nothing, the section is accepted with no notes; otherwise it is accepted as it is, with that review's list as the remaining notes. There is no third fix. Decides ReviseSection `revised` → ReviewSection, CheckRounds `roundsUsed` → KeepNotes, and the ends `accepted` and `acceptedWithNotes`.
- **q2** (owner): the report ends failed and is never assembled with a section missing; no recovery step is required. Decides WriteSections `childFailed` → end `failed`.
- **q3** (owner): cancelling at the brief ends the report abandoned, with no new outcome. Decides GiveBrief `cancelled` → end `abandoned`.
- **q4** (owner): changes can be asked only to the sections of the outline; the introduction and the conclusion are written again when the report is assembled again. Decides which names ApproveReport `changesAsked` accepts, and what AssembleReport writes on every visit.
