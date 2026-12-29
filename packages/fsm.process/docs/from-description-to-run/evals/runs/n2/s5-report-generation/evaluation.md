# Evaluation: s5-report-generation, run n2 (Formalize3)

Total **23 / 24**, C9 **pass**. Everything below was rerun on fresh copies (`check.sh`, frozen scripts), not taken from `RESULT.md`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `valid: Report, Section`, no warning; `validate: ok; build: ok` on both copies. |
| C2 | 3 | 24 of 24 scripted paths PASS on both copies. All expected ones are there: `approved`; `approve-outline-sent-back`; `section-review-fixes-needed-twice` and `section-review-accepted-as-is` (Draft x3, Review x3, `acceptedAsIs`); `final-approval-section-changes-asked` (4 children for two change rounds: only section 2 is spawned again); cancel at the outline and at the final approval, each by answer and by decline. |
| C3 | 3 | Each of the five stages, the ends, both agents of a section, the two-round bound, the notes and the appendix are in the charts. Additions are justified: `frameChangesAsked` is the owner's answer `i2`; `workStopped` is marked `(engine)`; declining the brief goes to the source's `abandoned`. |
| C4 | 3 | See below. |
| C5 | 2 | Descriptions are imperatives and events name one fact. But `Report/Tell` claims "how far the report is" and "what is done", and does not deliver it for sections. `MAPPING.md` proves that criterion with "Tell sends no told". The code states' goals repeat their outcomes word for word. |
| C6 | 3 | CEL tables only, no trigger code. Spawn key `section-<number>-v<visit>` is fixed per visit. Loops without a person are bounded: `fixRounds` < 2, and `rounds.max` 3 on each agent. The only imports are the stand-ins' own files. |
| C7 | 3 | The two runs give the same end, instance count, file names and file contents for all 24 paths (hashes compared: `SAME`). |
| C8 | 3 | `LOG.md`: 3 `Compile`, 3 `Check`, 496 s machine time, $2.666, 8 agent calls, 1 question round, no dead end. |
| C9 | pass | `check.sh <copy> claude real-approved`: `ended (approved)`. |

## C4 in detail

- **Primitives.** People are `asks`; sections are spawned children joined on `accepted`; joining and composing are `write` steps, not agents; results come back through the shared data (`sections/<n>.md`, `notes/<n>.md`). The source has no wait and the owner confirmed no deadline (`i5`).
- **Hierarchy.** `Outline` (propose until approved), `Assembly` (join, frame, compose) and `Section/Writing` (draft and review until accepted) are real phases, each with a description, an outcome and outputs its leaves write.
- **Agent states.** All tiers and efforts fit; none names a vendor's model.

| state | tier | effort | verdict |
| --- | --- | --- | --- |
| `Report/ProposeOutline` | normal | medium | fits (writing) |
| `Report/Frame` | normal | medium | fits (writing) |
| `Section/Draft` | normal | medium | fits (writing) |
| `Section/Review` | normal | medium | fits (judging against rules) |

- **Context**, from `approved`, `root.1/jobs/agent.Draft.1.json`. It comes from the ancestors, not from hand-written text:

> ## Where this state sits
> - Part of the process Report — Take a request for a technical report from its brief, through an approved outline and reviewed sections, to a report the requester approves. Expected outcome: report.md holds the report the requester approved; else the requester cancelled, or stopped.md says what stopped the work.
> - Started by its state Report › Sections — Write every section at the same time; after a final approval that asks for changes, only the sections it names. […]
>   - variable `sections` = [{"number":"1","question":"What does the cache store?", …}]
> - Process Section — Write one section of the report: draft it, or revise it from the requester's comments, and have it reviewed until it is accepted. […]
> - Inside Section › Writing — Draft the section and have it reviewed, revising until it is accepted or two rounds of fixes are spent. […]

A small redundancy: each prompt lists its inputs twice, under "Inputs" and under "What to read".

## C9 in detail

The real path went through the agent loop unprompted: `root.2` ran `Draft -> Review -fixesNeeded-> Draft -> Review -sectionAccepted-> Publish`. `root.1` was accepted at once. `report.md` has the title, introduction, both sections in outline order and the conclusion; with no remaining notes there is no appendix. The writers had no facts about the API and marked them "To confirm" rather than inventing them. Not exercised with real agents: a revision from the requester's comments, and the spent bound.

## Do the paths prove anything?

Yes. `check.sh` prints no `AMBIGUOUS` line, and five faults I put into copies were each caught:

| fault | paths that failed |
| --- | --- |
| children get no `changes` | the 4 `final-approval-section-changes-asked*` |
| `skipIf` removed (all sections written again) | the same 4 |
| children get no `current` text | the same 4 |
| fix bound 2 lowered to 1 | `section-review-accepted-as-is`, `section-review-fixes-needed-twice` |
| `frameChanges` dropped | `final-approval-frame-changes-asked` |

Limits:

- The faults are caught by the stand-ins refusing wrong inputs, not by the `files` checks. A redone section has the same stand-in text as the first ("Round 1 of When entries are dropped"), so the final files do not show that section 2 was rewritten.
- Four pairs are never taken: `Sections:childFailed`, `SectionsChildFailed:sectionsChildFailed`, `Draft:checkFailed`, `Review:checkFailed` (`unproved` lines).

## Findings

1. **skill (Formalize3), medium. `stopped.md` leaves out finished sections.** In `section-review-stopped-review-stopped-elsewhere`, section 2 was accepted and is in `shared/sections/2.md`, but `stopped.md` says only "The outline is approved; the report is not assembled." The reviewer raised this and it was left open. Fix: in `formalize3/writer/GUIDE.md`, a step that tells what stopped lists the items already done, from the shared data.
2. **skill (Formalize3), medium. A filled answer is dropped without a word.** At `FinalApproval`, `changeFrame` with `sectionChanges` filled goes on and clears the section changes. The generated path `final-approval-frame-changes-asked` does exactly that ("2: Give the lifetime in minutes.") and passes. The field's description says it is read only with `changeSections`, but nothing asks again. Fix: a check in `formalize3/compiler/completeness.ts` for an answer that ignores an optional field another answer reads.
3. **skill (Formalize3), medium. `RESULT.md` lists a fixed problem as open.** It says `["Sections","childFailed",""]` leaves the process directly. The chart now routes it to `SectionsChildFailed`, then `Tell`. Fix: `reviewReport` in `formalize3/compiler/review.ts` joins the open findings of all rounds; mark those of earlier rounds whose part was not read again, or whose place has changed.
4. **skill (Formalize3), low. Broken proof text.** `MAPPING.md`, `Report/Tell`: "Tell sends no told". The event was renamed to its end's, `workStopped`, and `proofOf` in `formalize3/compiler/acceptance.ts` looks for the old name on a write step. Fix: resolve the renamed event there, and make an unresolved proof a compile error.
5. **skill (Formalize3), low. `Frame` may ignore the requester's comments.** `Draft` must change `section.md` when sent back; `Frame` has no such rule, because `evidenceOf` in `formalize3/compiler/chart.ts` sees only a direct send-back, and this one goes through `Join`. An unchanged introduction and conclusion pass, and only the requester would notice. Fix: also require a change when a cell such as `frameChanges` is not empty.
6. **skill (Formalize3), low. Code states have no goal of their own.** Their goal and criterion copy the outcome (`acceptance.ts`, `goal: x.goal ?? x.outcome`), while the same file refuses that in the model (`goal-repeats`). Fix: leave the goal out where there is none.

There are no `FRICTION:` lines to quote: this run has no session log of the skill's kind.

## What the model could not express

`RESULT.md` declares no departures, and I found nothing the source asks for that the library lacks. Two things are only approximated:

- Changes to named sections are one text, a line per section (`2: Give the lifetime in minutes.`), parsed in CEL. A comment on one section cannot span lines.
- A generated path cannot make `childFailed` happen, so that route is unproved.

## Top three changes that would have raised the score

1. `formalize3/writer/GUIDE.md`: the step that reports a stop lists what is already done, per item (finding 1, C5).
2. `formalize3/compiler/acceptance.ts`: resolve renamed events, fail on an unresolved proof, and do not copy outcomes into goals (findings 4 and 6, C5).
3. `formalize3/compiler/completeness.ts`: refuse an answer that silently drops a field the person filled (finding 2). It cost no point here, but it loses a person's input.
