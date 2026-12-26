# Analysis: Writing a technical report

Source: "A requester asks for a technical report on a subject." Quotes below are the source's words; items without a quote are marked `(engine)` or `(assumed)`.

## Cast

| Role | Kind | What it does | Notes |
|---|---|---|---|
| requester | person | "gives the subject, the audience, and up to eight questions"; "approves the outline or sends it back with comments"; "approves the report or asks for changes to named sections"; "cancels at the outline or at the final approval" | starts the run ("A requester asks for a technical report") |
| assistant | AI agent | "proposes an outline", "revises it until it is approved"; writes the "introduction and a conclusion" | |
| writer | AI agent, one per section | drafts its section; "the writer revises" | "each by its own writer (an AI agent)" |
| reviewer | AI agent ("another AI agent") | checks a section "against its bullet points and the audience"; "either accepts it or lists what to fix" | separate from the writer; the only sender of `accepted` and `fixesListed` |

Out of run: none. The report's approver is the requester, inside the run.

## Data

| Entity / value | Content | Written by | Read by |
|---|---|---|---|
| Brief | "the subject, the audience, and up to eight questions the report must answer" (1 to 8 questions) | requester (`Brief`) | assistant (outline, introduction, conclusion), writers and reviewers (subject, audience, their section's question) |
| Outline | "a title and one section per question (each section with a heading and two or three bullet points of what it will say)"; sections ordered, each tied to its question and with a stable id | assistant (`ProposeOutline`) | requester (`ApproveOutline`), the fan-out (one item per section), writers, reviewers, `Assemble` (title and order), `ApproveReport` (the sections that can be named) |
| Outline comments | "sends it back with comments" | requester (`ApproveOutline`) | assistant (`ProposeOutline`, on a send-back) |
| Section text | one per outline section; the current version | that section's writer | its reviewer, `Assemble`, the writer again when revising |
| Fix list / notes | "lists what to fix"; what is still open at the end is "the reviewer's remaining notes kept beside it" | reviewer (`CheckSection`) | writer (`ReviseSection`), `Assemble` (appendix) |
| Fix-round count | per section, revisions made in this pass of step 3; starts at 0 | code, `(engine)` | `DecideRound` |
| Sections to write | all sections on the first pass; only the named ones after a change request | code, `(engine)` | `WriteSections` |
| Change request | "changes to named sections": section ids, with what to change in each | requester (`ApproveReport`) | `WriteSections` (which), the named sections' writers and reviewers (what) |
| Report | title, introduction, sections "in outline order", conclusion, "Remaining reviewer notes … listed in an appendix" | `Assemble` (assistant writes introduction and conclusion) | requester (`ApproveReport`); the run's result |

## Outside

None. The source names no repository, tracker, email, URL or outside file: all material comes from the brief, and the report is the run's own output.

## States

### Main process

| State | Kind | Role | Source's words | Events → where |
|---|---|---|---|---|
| `Brief` | person's step (form) | requester | "The requester gives the subject, the audience, and up to eight questions the report must answer." | `briefGiven` → `ProposeOutline`; `cancelled` (form declined) → end `abandoned` (answer q1) |
| `ProposeOutline` | agent work | assistant | "proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)"; "revises it until it is approved" | `outlineProposed` → `ApproveOutline`. On a send-back it revises the current outline from the comments |
| `ApproveOutline` | person's step (approval, sees the outline) | requester | "The requester approves the outline or sends it back with comments" | `approved` → `WriteSections`; `sentBack` (comments required) → `ProposeOutline`; `cancelled` (also a declined form) → end `abandoned` |
| `WriteSections` | per-item, parallel: one `WriteSection` child per section to write | writers, reviewers | "Every section is written at the same time, each by its own writer (an AI agent)."; "only those sections go through step 3 again" | `sectionsAccepted` ("When every section is accepted": every child ended, by either accepting end) → `Assemble` |
| `Assemble` | agent work (introduction, conclusion) plus code (join, appendix) | assistant | "the sections are joined in outline order under the title, with an introduction and a conclusion written by the assistant. Remaining reviewer notes are listed in an appendix." | `assembled` → `ApproveReport` |
| `ApproveReport` | person's step (approval, sees the report) | requester | "The requester approves the report or asks for changes to named sections" | `approved` → end `approved`; `changesAsked` (at least one named outline section, with what to change in each; the title, introduction and conclusion cannot be named, answer q3) → `WriteSections`, named sections only; `cancelled` (also a declined form) → end `abandoned` |

`Assemble` checks: the section texts are joined unchanged, each once, in outline order, not in finishing order; the title is the one approved in the outline, at every assembly; the introduction and conclusion are written again at each assembly (answer q3); the appendix lists every remaining note with its section. The join and appendix are better done by code, so that the assistant writes only the introduction and the conclusion.

### Per section: child process `WriteSection`

Given: subject, audience, the section (question, heading, bullet points); on a rerun also its current text and the requester's requested changes.

| State | Kind | Role | Source's words | Events → where |
|---|---|---|---|---|
| `DraftSection` | agent work | writer | "A section is first drafted" (on a rerun: reworks the current text to the requester's changes, gap G5) | `drafted` → `CheckSection` |
| `CheckSection` | agent work (review) | reviewer | "checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" (on a rerun, also against the requested changes) | `accepted` → child end `accepted`; `fixesListed` → `DecideRound` |
| `DecideRound` | decision `(engine)`: fix rounds made, against 2 | (decision) | "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it." | `fixNeeded` (rounds made < 2) → `ReviseSection`; `roundsSpent` (rounds made = 2, so after the third check) → child end `acceptedAsIs`, keeping the third check's notes (answer q2) |
| `ReviseSection` | agent work | writer | "and the writer revises" | `revised` (adds one round) → `CheckSection` |

## Ends

Main process:

- `approved`: "The report ends approved". The requester approved the assembled report at `ApproveReport`; the report holds the title, introduction, every section in outline order, conclusion, and an appendix when any reviewer note remains.
- `abandoned`: "abandoned when the requester cancels at the outline or at the final approval". Reached from `ApproveOutline` and `ApproveReport`, and from a declined `Brief` (answer q1; the owner's choice, not stated by the source). What was written so far stays, but no report is approved.
- Engine ends: `failed` (from `ProposeOutline`, `Assemble`: an agent failed); `childFailed` (from `WriteSections`: a section's child failed). No `timedOut`: the source sets no time limit.

Child `WriteSection`:

- `accepted`: "the reviewer … accepts it". The section text exists; no notes remain (at the first, second or third check).
- `acceptedAsIs`: "accepted as it is, with the reviewer's remaining notes kept beside it". The section text and non-empty notes exist, after exactly two fix rounds; the notes are those of the third check, made on the final text (answer q2).
- Engine end: `failed` (from `DraftSection`, `CheckSection`, `ReviseSection`), seen by the main process as `childFailed`.

To the main process both accepting ends count as "accepted".

## Loops

| Loop | States | Bound or who ends it |
|---|---|---|
| Outline revision | `ApproveOutline` `sentBack` → `ProposeOutline` → `ApproveOutline` | No bound: "revises it until it is approved". The requester ends it, by approving or cancelling |
| Section fixes | `CheckSection` → `DecideRound` → `ReviseSection` → `CheckSection` | "After two rounds of fixes": at most 2 revisions, so at most 3 checks (answer q2); the third check never leads to another fix; counted per section and per pass of step 3 |
| Report changes | `ApproveReport` `changesAsked` → `WriteSections` → `Assemble` → `ApproveReport` | No bound in the source. The requester ends it, by approving or cancelling |
| Form asked until usable `(engine)` | `Brief`, `ApproveOutline`, `ApproveReport` each on itself | Unusable answers (see answer q3 and G4) are refused by the form and asked again; the requester ends it, by a usable answer or cancelling |

## Waits

None with a duration. The three requester steps wait for the requester with no deadline; the source names no timer, reminder or reply from outside.

## Gaps

Points the source leaves open:

- **G4. Unusable answers.** "up to eight questions" gives no lower limit, and "one section per question" needs at least one. Reading: subject, audience and 1 to 8 questions are required; a ninth question is refused, not dropped. A send-back needs comments ("sends it back with comments"); a change request needs known sections, with what to change in each.
- **G5. What "go through step 3 again" starts from.** Step 3 says "first drafted". Reading: the writer reworks the section's current text to the requester's changes, rather than starting blank, then the same check and fixes follow. The fix count starts again at 0, since the whole step is gone through again. Settled by "go through step 3 again"; not asked.
- **G6. Notes across passes.** Reading: a redone section's text and notes replace its earlier ones; untouched sections keep theirs, so the appendix always shows the notes on the current texts.
- **G7. No notes left.** Reading: the appendix is left out when no section has remaining notes.
- **G8. A section's agent fails.** Reading: the run ends `childFailed`; assembly needs "every section … accepted", so a report with a missing section is never assembled.
- **G9. Outline out of shape.** "one section per question", "two or three bullet points". Reading: these are checks on `ProposeOutline`'s output (as many sections as questions, each with a heading and 2 or 3 bullets), not a route.

Sentences deciding one case two ways: "When every section is accepted" (step 4) beside sections that still have reviewer notes. Settled by the more specific "After two rounds of fixes the section is accepted as it is": such a section counts as accepted.

Out of scope: none. No sentence exists only for the source's own runtime.

## Answers

- **q1** (owner): cancelling at the brief ends the run `abandoned`, as at the other two steps. The owner accepts this as a choice; the source does not state it. Decides `Brief` `cancelled` → `abandoned`.
- **q2** (owner): the section is checked once more after the second fix: at most two fixes and three checks. The last check never triggers another fix; the section is accepted either way, with the notes still open, or none. Decides `CheckSection`, `DecideRound` and the child ends `accepted` and `acceptedAsIs`.
- **q3** (owner): changes only to named outline sections: a request names at least one and says what to change in it. The introduction and conclusion are written again at each assembly; the title stays as approved in the outline. Decides `ApproveReport` `changesAsked` and `Assemble`.
