# Analysis: Writing a technical report

Source: `source.md` ("Writing a technical report"), five numbered steps and one sentence on the ends.
Points marked (Gn) are readings explained in `## Gaps`; (qn) are settled in `## Answers`.

## Cast

| role | does | source's words |
|---|---|---|
| requester (a person; **starts the run**) | gives the brief; approves, sends back or cancels the outline; approves, asks changes to, or cancels the report | "A requester asks for a technical report on a subject."; "The requester approves the outline or sends it back with comments"; "The requester approves the report or asks for changes to named sections" |
| assistant (AI agent) | proposes and revises the outline; writes the introduction and the conclusion | "The assistant proposes an outline"; "the assistant revises it until it is approved"; "an introduction and a conclusion written by the assistant" |
| writer (AI agent, one per section) | drafts its section, revises it on the reviewer's list | "each by its own writer (an AI agent)"; "the writer revises" |
| reviewer (another AI agent) | checks a section; accepts it or lists what to fix | "checked by a reviewer (another AI agent) against its bullet points and the audience"; "either accepts it or lists what to fix" |

- Writer and reviewer are separate agents ("another AI agent"): the writer never judges its own section, and only the reviewer sends `accepted` or `fixesListed`.
- Out of run: none. The source names nobody outside the run who is waited for or handed an end.

## Data

| entity / value | content | written by | read by |
|---|---|---|---|
| brief: `subject`, `audience`, `questions` | "the subject, the audience, and up to eight questions the report must answer"; 1 to 8 questions (G2) | requester, in Brief | assistant (outline, introduction, conclusion); `audience` also by every writer and reviewer |
| outline | "a title and one section per question (each section with a heading and two or three bullet points of what it will say)": title; ordered sections, each with an id, its question, heading, 2–3 bullets | assistant | requester; the fan-out (one item per section); writer and reviewer (their section); assembly (order, title) |
| outline comments | "sends it back with comments" (required on a send-back) | requester | assistant, on revision |
| section text, one per section | "A section is first drafted", then revised | its writer | its reviewer; assembly; requester, in the report |
| review verdict and fix list, per section and check | "either accepts it or lists what to fix" | reviewer | round decision; writer, on revision |
| fix rounds done, per section | counted for "After two rounds of fixes"; starts at 0 on each pass through step 3 (G4) | code | round decision |
| remaining notes, per section | "the reviewer's remaining notes kept beside it"; empty when the reviewer accepted the section | reviewer (the fix list of its last review only, q2), kept by code | assembly (appendix) |
| introduction, conclusion | "an introduction and a conclusion written by the assistant" | assistant | assembly |
| report | "joined in outline order under the title", with introduction, conclusion, and "Remaining reviewer notes are listed in an appendix" (no appendix when there are no notes, G7) | code, from the parts above | requester |
| change request: named sections, with what to change in each | "asks for changes to named sections" | requester, in Final approval | selection of the sections to redo; their writers and reviewers |

## Outside

None. The source names no repository, tracker, email or URL. Brief, outline, sections and report are the run's own files and values.

## States

### The report (main process)

| state | kind | role | source's words | events → target |
|---|---|---|---|---|
| Brief | person's step | requester | "The requester gives the subject, the audience, and up to eight questions the report must answer." | `briefed` → Outline; `cancelled` → end `abandoned` (q1) |
| Outline | agent work | assistant | "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)."; "the assistant revises it" | `outlined` → ApproveOutline; `failed` → end `failed` |
| ApproveOutline | person's step | requester | "The requester approves the outline or sends it back with comments" | `approved` → WriteSections (all sections); `sentBack` (comments) → Outline; `cancelled` → end `abandoned` |
| WriteSections | parallel per-item work: one child per section, all at once | (join) | "Every section is written at the same time, each by its own writer"; "only those sections go through step 3 again" | `sectionsAccepted` (every section started in this pass is accepted) → WriteIntroAndConclusion; `childFailed` → end `failed` (q4) |
| WriteIntroAndConclusion | agent work | assistant | "with an introduction and a conclusion written by the assistant"; written again at every assembly, from the current sections (q3) | `written` → JoinReport; `failed` → end `failed` |
| JoinReport | code | (engine) | "the sections are joined in outline order under the title"; "Remaining reviewer notes are listed in an appendix" | `assembled` → ApproveReport |
| ApproveReport | person's step | requester | "The requester approves the report or asks for changes to named sections" | `approved` → end `approved`; `changesAsked` (one or more named sections of the outline, each with what to change; not the title, introduction or conclusion, q3) → WriteSections (only those sections); `cancelled` → end `abandoned` |

WriteIntroAndConclusion and JoinReport together are step 4, "Assemble"; the Designer may group them in one composite. Joining is exact work (order, title, every note present), so it is code; only the introduction and the conclusion need the assistant.

### One section (per-item process, one run per section)

Input: the section's heading, question and bullets, the subject and audience; on a redo also its current text and the requester's change request.

| state | kind | role | source's words | events → target |
|---|---|---|---|---|
| DraftSection | agent work | writer | "A section is first drafted"; on a redo it rewrites the current text to the requester's request (G4) | `drafted` → ReviewSection; `failed` → end `failed` |
| ReviewSection | agent work | reviewer | "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `accepted` → end `accepted`, no notes; `fixesListed` → CheckRounds; `failed` → end `failed` |
| CheckRounds | decision: fix rounds done against 2 | (decision) | "After two rounds of fixes the section is accepted as it is" | `roundsLeft` (fewer than 2 done) → ReviseSection; `roundsSpent` (2 done) → end `acceptedWithNotes`, the fix list of this last review alone kept as remaining notes (q2) |
| ReviseSection | agent work | writer | "the writer revises" | `revised` (one more round done) → ReviewSection; `failed` → end `failed` |

## Ends

| end | process | what must hold | source's words |
|---|---|---|---|
| `approved` | report | the requester approved the assembled report: title, introduction, every section in outline order, conclusion, and an appendix with all remaining notes when there are any | "The report ends approved" |
| `abandoned` | report | the requester cancelled, at the outline or the final approval (or declined the brief, q1); what was written so far stays, nothing is approved | "or abandoned when the requester cancels at the outline or at the final approval" |
| `accepted` | section | the reviewer accepted the section; its notes are empty | "the reviewer either accepts it" |
| `acceptedWithNotes` | section | two rounds of fixes are done and the reviewer still lists fixes; the text is kept as it is with those notes beside it | "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it." |
| `failed` | both | engine failure, not in the source: an agent (outline, introduction and conclusion, writer, reviewer) failed, or a section's child run did (`childFailed`); reported as a failure, never as `abandoned`, and no report is assembled without the section (q4) | (engine) |

`timedOut` is not needed: the source has no deadline.
Both `accepted` and `acceptedWithNotes` count as "accepted" for "When every section is accepted".

## Loops

| loop | bound | source's words |
|---|---|---|
| Outline → ApproveOutline → Outline | none; the requester ends it, by approving or cancelling | "the assistant revises it until it is approved" |
| ReviewSection → CheckRounds → ReviseSection → ReviewSection | 2 rounds of fixes per section and pass: at most 1 draft, 2 revisions, 3 reviews; the second revision is always reviewed (q2) | "After two rounds of fixes the section is accepted as it is" |
| ApproveReport → WriteSections → assemble → ApproveReport | none; the requester ends it, by approving or cancelling | "only those sections go through step 3 again before the report is assembled again" |
| Brief asked again until usable (subject, audience, 1–8 questions) | the requester ends it, by a usable answer or by declining; form checks suffice, no separate state | "up to eight questions" |

## Waits

No deadline, timer or outside reply. Three open-ended waits on the requester: Brief, ApproveOutline, ApproveReport (G8). The join in WriteSections waits for every section of the pass: "When every section is accepted".

## Answers

- **q1** (owner): declining the brief ends the run `abandoned`; without a brief there is nothing to write. Decides Brief `cancelled` → `abandoned`.
- **q2** (owner): the section is reviewed one last time after the second fix, at most three reviews and two revisions. If that review accepts, no notes remain; otherwise the section is accepted as it is with only that review's notes. Decides ReviseSection → ReviewSection, CheckRounds (bound 2) and the ends `accepted` / `acceptedWithNotes`.
- **q3** (owner): changes only to named sections, at least one, each with what to change (the last is sensible practice, not text). The title was settled with the outline; the introduction and conclusion belong to "Assemble" and are written again each time. Decides ApproveReport `changesAsked` and WriteIntroAndConclusion.
- **q4** (owner): a section's technical failure ends the whole run `failed`, not `abandoned` (reserved for the requester cancelling); never assembled without the section. Retrying a transient failure first is allowed, not required; the model has no retry. Decides WriteSections `childFailed` → `failed`.

## Gaps

Settled by the owner and listed in `## Answers`: G1 (q1), G3 (q2), G5 (q3), G6 (q4).


- **G2, fewest questions.** "up to eight questions" gives no minimum. Reading: at least one, since the outline has "one section per question" and a report with no section has nothing to write. More than eight is refused by the form. Not asked: it follows from the source.
- **G4, the redo of a named section.** "only those sections go through step 3 again". Reading: the whole of step 3 again, so with a fresh allowance of two rounds of fixes; the writer starts from the current text and the requester's request, the reviewer checks also against that request, and the new notes replace the section's old ones. Sections not named keep text and notes unchanged. Not asked: "step 3 again" settles the bound.
- **G7, no remaining notes.** "Remaining reviewer notes are listed in an appendix". Reading: no appendix when no section has notes; otherwise notes are grouped by section, in outline order. Not asked: no route depends on it.
- **G8, no time limits.** The source gives none for the requester's answers. Reading: the run waits as long as needed. Not asked: adding a deadline would invent a rule.
- **G9, "accepted" twice.** "the reviewer either accepts it" and "the section is accepted as it is" name two facts. Reading: two section ends, `accepted` and `acceptedWithNotes`, both satisfying the join.
- **G10, "cancels" against the two-way choices.** Steps 2 and 5 name two answers (approve; send back or ask for changes), the last sentence adds cancelling at both. No conflict: three answers at each.
- **Out of scope:** no sentence. "A requester asks for a technical report on a subject." is the start of the run, carried by Brief.
