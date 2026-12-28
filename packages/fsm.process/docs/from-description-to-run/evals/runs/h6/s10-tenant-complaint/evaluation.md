# Evaluation: s10-tenant-complaint (h6, Formalize3)

Total **21 / 24**, C9 **pass**. The library was compiled from `model.json`; no session followed the skill, so there are no `FRICTION:` lines to quote.

## How it was rerun

- Frozen scripts, repository CLI. The first plain `check.sh` run was stopped after about ten minutes: 4 paths reported, 1 PASS and 3 NOT ENDED on the library's real timers.
- The full rerun therefore used copies made by `formalize3/compiler/short.ts` (only the timers differ, checked by diff): 25 paths with the waits shortened, 36 with the deadlines too, for copy a and then copy b, about 90 s each. The plain library was not run on all 61 paths; six paths that need no timer were rerun on it and passed.
- Two probes of mine: a withdrawal after the notice, and old facts found admissible.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate: ok; build: ok` on every copy, no warning lines. The session's `validate --strict`: `valid: Complaint`. |
| C2 | 3 | 61 of 61 paths pass on each copy (25 + 36). Every path of the expectations has one: accepted claim (`settled`), contested, agreed and performed after a spent postponement (`postponement-left-postponement-spent-settled`), not performed, partial with recommendation (`as-given`), no agreement, refused signatures, silence, settlement accepted and refused, inadmissible confirmed and admitted, lease late, withdrawal before and after the notice. A second postponement is never offered (`PostponementLeft`). |
| C3 | 2 | All stages, persons, periods and six distinct ends are there. A partial agreement gives a record and a recommendation. Omitted: on a withdrawal the landlord is not told and no closing file is written (departure in RESULT.md; confirmed by probe). I count these as one omission, since both come from the same missing step. |
| C4 | 2 | Right primitives: forms, decisions, timers (15d, 10d, 30d, hearingAt, followUpAt), agents with `Write`. Tiers fit (below). Minor gaps: a declined withdraw form is not offered again during the landlord's 30 days; duplicated record, follow-up and recommendation steps; follow-up in no phase; the summary's check does not look for a suggested outcome. |
| C5 | 2 | Imperative descriptions, one fact per event. The root's outcome (the file closed with its result) is not produced on the withdrawn route beyond the end's name; the record phases' outcome names signatures that are not in their outputs. |
| C6 | 3 | CEL tables only; `cases: ok (59 table leaves, 23922 cases)`, `routes: ok`. Agent loops stop at 3 rounds, then a person takes over; the other loops pass through a person. |
| C7 | 3 | Same verdicts on a and b; all 61 `trace.json` files are byte-identical. No spawned children. |
| C8 | 3 | `LOG.md`: 2 Compiles, 1 Check, no dead end; 1235 s machine time, $2.212, one question round. |
| C9 | pass | `real-as-given` with `claude`, waits shortened: `PASS real-as-given (settled)`, one call each of WriteSummary and DraftRecord. DraftEarlyRecord was not run by a real agent. |

## Real agent output

- `summary.md` has the four headings, counts no fact as agreed, lists `lease-ruiz.pdf` and `repair-log.pdf` as not read, takes no side and suggests no outcome.
- `record.md` has one obligation with who, what and by when, as in the terms.

## Hierarchy and agents

The nine composites are real phases, each with a description and an outcome. Weak spots are the duplicates and the undeclared signatures.

| Agent state | Tier | Effort | Fit |
| --- | --- | --- | --- |
| WriteSummary | normal | medium | yes: neutral writing from both sides' papers |
| DraftRecord | normal | medium | yes |
| DraftEarlyRecord | normal | medium | yes |

"Where this state sits", from the C9 run's `agent.WriteSummary.1.json`:

> - Process Complaint — Take a tenant's complaint against a landlord from filing to the closing of the file. Expected outcome: The file is closed with its result: inadmissible, struck out, settled, recommendation, not performed, or withdrawn.
> - Inside Complaint › Summary — Write the case summary and correct it until the conciliator takes it. Expected outcome: summary.md holds the summary the conciliator takes to the hearing.

The context comes from the ancestors and the inputs. "What to read" in the prompt repeats the engine's own Inputs section.

## Path checks

Nearly every path pins its `route`, which makes it distinct, and there is no `AMBIGUOUS` line. The `files` and `vars` checks are often shared by paths with the same end and add little there. `paths-needed` would keep 3 of the 26 paths in the waits copy. The withdrawal paths check no closing file, so the omission above does not show.

## Expectations

- Met: both admissibility grounds and the review; the lease deadline; four landlord answers; one settlement proposal; the summary loop (left to the conciliator, unbounded); the 15-day rule; one postponement; two signatures; follow-up and certificate; the question on the tenant's silence; six ends.
- Partly met: the summary's check (nothing on a suggested outcome); the two-year limit (a person's judgement with no date rule); withdrawal (landlord not told).

## What the model could not express

- A step after a cancel: the closing file and the notice to the landlord.
- A deadline length read from a parameter (reviewDays, answerDays).
- Offering a declined cancel again without restarting the step's timer.
- A cancel during an agent's work: it takes effect at the next step that waits.
- Today's date: the registry types it, since rules cannot read the clock.

## Top three changes to Formalize3

1. `model.schema.json` with `compiler/chart.ts` and `writer/GUIDE.md`: a `cancel` that leads to steps (C3, C5).
2. `compiler/chart.ts`: offer the cancel again after a decline, and say in the form what declining does (C4).
3. `writer/GUIDE.md` with `compiler/completeness.ts`: a prohibition in the source needs a check and a counter-example (C4).

## Findings

1. **skill, high.** A withdrawal ends the run at once: no closing.md states the result `withdrawn`, and the landlord, already notified, is not told. Source step 13 and the closing sentence ask for both. Reproduced with a probe that withdraws at LandlordAnswer: it ends `withdrawn` with landlordNotice.md as its only file. The writer recorded it as a departure ("no step can follow it").
   Fix: Let `cancel` lead to a step or a closing phase, not only to an end: add `next` to `cancel` in packages/fsm.process/docs/from-description-to-run/formalize3/model.schema.json (about line 479), route the withdraw event there in packages/fsm.process/docs/from-description-to-run/formalize3/compiler/chart.ts, and describe it in packages/fsm.process/docs/from-description-to-run/formalize3/writer/GUIDE.md line 15 (a source that says who is told on a cancel gets a decision on what was already sent, a notice and a closing file).
2. **skill, medium.** A tenant who declines the withdraw form in AskReview, LandlordAnswer or EarlyAskPerformed is not offered it again in that step, so during the landlord's 30 days the right to withdraw "at any time" is lost by one click (RESULT.md, Departures). In AskLease the tenant's decline means withdrawal, but the form's message only says to send the lease or be struck out.
   Fix: packages/fsm.process/docs/from-description-to-run/formalize3/compiler/chart.ts (the re-offer rule, about line 688): offer the cancel form again without re-entering the step, so its timer keeps running; if the engine cannot reopen one form alone, that is the missing engine feature. Where a decline is the cancel, have the compiler append to the form's message what declining does.
3. **skill, medium.** Nothing in the summary's check looks for a suggested outcome. WriteSummary's rule tests the four headings and that a sent-back text changed; the source says the summary "takes no side and does not suggest an outcome", which stands only in the brief and in the by-hand form's message. No finding told the writer.
   Fix: packages/fsm.process/docs/from-description-to-run/formalize3/writer/GUIDE.md, the agent section (line 40): a prohibition in the source needs a `check` that refuses its plain wordings, with a `counterExample`; packages/fsm.process/docs/from-description-to-run/formalize3/compiler/completeness.ts: report a brief with such a prohibition and no counterExample.
4. **skill, low.** The generated paths withdraw only at File, CheckAdmissible, AskLease and EarlyAwaitFollowUp. None withdraws after the notice and before a hearing (LandlordAnswer, Summary, Scheduling), and the withdrawal paths check no closing file, so the missing notice shows in no check.
   Fix: packages/fsm.process/docs/from-description-to-run/formalize3/compiler/routes.ts: one cancel path per phase the cancel is offered in, at least one on each side of a cell that the end's outputs name (landlordNotified).
5. **skill, low.** The chart holds two copies of the record phase, of the 60-day wait and of the follow-up question (Early… and late), and two of the recommendation. The copies of the record and follow-up keep the cancel on one side only; the prompts DraftRecord.md and DraftEarlyRecord.md are identical. The follow-up steps stand loose at the root, in no phase. Because of the split, a tenant may still withdraw after both parties signed (a stated assumption).
   Fix: packages/fsm.process/docs/from-description-to-run/formalize3/model.schema.json and packages/fsm.process/docs/from-description-to-run/formalize3/compiler/chart.ts: let `cancel` take a condition beside `before` (for example `while: hearingResult is unset`), so one phase can serve both routes.
6. **skill, low.** The two-year limit is judged by the registry alone: the form accepts `admissible` for any factsDate. A probe with facts of 2019-01-01 found admissible went on to the landlord. The source gives the check to the registry, so this is a missing guard, not an omission.
   Fix: packages/fsm.process/docs/from-description-to-run/formalize3/writer/GUIDE.md: where a person applies a dated limit, ask for today's date as SetHearing does and refuse an answer the dates contradict.
7. **skill, low.** Record's and EarlyRecord's outcome says both signatures are known, but tenantSignature and landlordSignature are not in their declared outputs. reviewDays and answerDays change the letters but not the deadlines (15d and 30d are fixed), so a changed parameter makes the letter wrong.
   Fix: packages/fsm.process/docs/from-description-to-run/formalize3/compiler/chart.ts: declare as phase outputs the cells its outcome names; packages/fsm.process/docs/from-description-to-run/formalize3/compiler/completeness.ts: report a parameter that restates a fixed deadline.
8. **engine, low.** check.sh on the library as delivered cannot end a path that waits on a real 10 to 60 day timer: each such path runs to the 300 s limit. My first plain run was stopped after about ten minutes with 4 paths reported, 3 of them NOT ENDED on such timers.
   Fix: .claude/skills/fsm-process-from-description/scripts/check.sh: when only a timer beyond the limit is armed, stop at once and say so, or build the short-timer copies itself.
