# Evaluation: s8-onboarding, f4 (Formalize3 compiler)

Total: **19 / 24**. C9: **not applicable** (no agent states). The library runs the source's process and all 35 generated paths pass. Three things cost it points: an answer from the owner is recorded as applied but is not implemented, the five-working-day deadline has no test, and a compiler bug made the writer remove a timer.

All runs used fresh copies and a frozen copy of the skill's scripts. The library keeps its real dates (March 2027), so the full pass was run in copies made with `formalize3/compiler/short.ts <work> <copy> waits`, which only shortens the pure waits. The as-shipped runs used `CHECK_LIMIT` 25 and 40 s; the waits last days to months, so a longer limit changes nothing. One as-shipped run was thrown away because two of my checks overlapped in the same copy; it was repeated on a fresh one.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate: ok; build: ok` on every copy; `routes: ok (Onboarding 74 pairs, TeamPart 28 pairs)`, `cases: ok (35 table leaves)`; no warning. |
| C2 | 2 | 35 of 35 PASS on both shortened copies, and each of the 10 minimum paths has a counterpart (table below). The deadline, which the expectations ask to be tested, has none: with all five `confirmBy` deadlines removed from `TeamPart`, still 35 of 35 PASS. As shipped, plain `check.sh` gives 15 PASS and 20 `NOT ENDED`, the same paths on two fresh copies: 19 stop at `WaitToSend`, one at the one-day stock wait. RESULT.md says so under "Shortened timers". |
| C3 | 2 | Every numbered step, person, wait and the parallel group is in the chart, and the withdrawal is offered on every waiting step before day one. Lost point: the owner answered that a team's refusal is escalated "without waiting for the deadline" (`logs/expert/r1-answers.txt`, `teamRefuses`). `Teams:notConfirmed` needs `children.all(c, c.status == "done")`, so it waits for the other teams. No departure says so. The one-day stock wait (not the next working day) is a stated departure. |
| C4 | 2 | People are `asks`, data decisions are CEL tables, waits are timers, and results come back through shared `confirmed/<owner>.md`. Lost point: the expectations ask for three different children, "not one child type per item". Here one `TeamPart` holds all three teams behind a `WhichTeam` switch, with one untyped `confirmation` for asset tag, desk number and registration. |
| C5 | 2 | Descriptions are imperatives and events name one fact. The root's outcome ("...; else the onboarding is cancelled") leaves out its third end, `leftOpen`. `ReadRating`'s and `AnyConfirmed`'s outcomes ("A follow-up is known to be needed, only when...") are not checkable facts. |
| C6 | 3 | CEL tables only, no hand-written code, one event per rule. Spawn keys are fixed per visit (`team-part-<team>-v<visit>`). `emailRounds` is bounded at 2; every other loop has a person in it. |
| C7 | 3 | All 35 `*.trace.json` files are byte-identical between the two shortened copies, child counts and files included. |
| C8 | 2 | `logs/metrics.json`: 4 `Compile`, 3 `Check`, 2 `Fix`; 702 s machine time without the expert's wait, 4 agent calls, $2.089. One dead end: both `Fix` rounds went to the same finding and ended by deleting the feature. |
| C9 | n/a | No agent states: no tier or effort to list, and no agent prompt to quote. |

### Expected paths

| Expected | Path | Note |
| --- | --- | --- |
| happy | `completed` | rating 4, approved first time |
| missing field, then complete | `complete-request-resubmitted-sets` | the first request is in fact complete; only People Ops' note says the laptop is missing |
| out of stock, other model | `team-part-settle-stock-other-picked-twice` | |
| out of stock, wait once | `team-part-settle-stock-wait-chosen` | |
| two email rounds, sent as it stands | `email-rounds-bound` | |
| escalation, new date, completion | `tell-new-date-teams-told-once` | reached by IT declining, not by the deadline |
| escalation, cancel | `settle-escalation-cancelled` | same |
| withdrawal during parallel work | `teams-cancelled` | |
| low rating, follow-up | `schedule-follow-up-follow-up-scheduled` | |
| no buddy named | `assign-buddy-assigned` | |

### Hierarchy

`Request`, `Preparation`, `WelcomeEmail`, `Survey`, `ItPart` and `PayrollPart` are real phases, each with a description, an outcome and outputs its leaves write. The stretch from `TellManager` to `WaitWeekEnd` stays flat at the root. MAPPING.md does not say why People Ops writes the email in a form rather than an agent drafting it; the source names People Ops, so this is accepted.

## My own paths

| Path | Result |
| --- | --- |
| Start date three days away, so `confirmBy` has passed: escalate, no team confirmed, move the date, complete | PASS |
| No contract attached (the default): "registered" is refused, Payroll asks, People Ops gives the file | PASS |
| No buddy named, to completion | PASS |
| Offer withdrawn while waiting for day one | PASS |
| IT declines while the other two teams are still open | NOT ENDED: `root.1` completed, `root` still in `Preparation/Teams`, no escalation |

So the deadline does work; it is only untested.

## Do the path checks tell anything?

Routes, visits, form texts, files and vars separate most paths. `AMBIGUOUS` names two: `cancelled` and `completed`. I broke the process twice, in copies:

| Change | Caught? |
| --- | --- |
| all five `confirmBy` deadlines removed | **no: 35 of 35 PASS** |
| `escalation.md` lists the teams that **have** confirmed | **no: 35 of 35 PASS** (the check only looks for the heading "Not confirmed:") |

`check.sh` also reports `AnyConfirmed:noneConfirmed` and `WhichTeam:forFacilities` as branches no path takes. The second is a gap in the checks only: every path that reaches `allConfirmed` goes through Facilities, but none names it in its route.

## Findings

1. **skill (compiler), high: a deadline's `set` never runs.** The compiler puts `set` on a rule tested by `forms.<id>.status == "expired"` (`formalize3/compiler/chart.ts:259-264`) but arms the timer on the state (`chart.ts:768-769`). The engine then takes the event straight from the timer. I recompiled the model as it was at the first `Fix` and reran its path: `surveyLate` has `"source":"timer"` and sets nothing, then `the entry of RemindSurvey failed: asks.remindSurvey.message: No such key: surveyState`. The compiler's data check and replay both count the `set` as done. In the final library the same dead `set` sits on five `TeamPart` forms, harmlessly, because each leads to an end. Fix: in `chart.ts`, send a deadline that has a `set` through an added leaf that applies it (for `after`, the form's own `deadline` may do); test it in `test/formalize3/`.
2. **skill (compiler), high: the writer is not told why a path failed.** Its whole finding was `[path:answer-survey-survey-late] expected completed, got failed`. It first split the form in two, then removed the one-day timer ("No timer does it", MAPPING.md Assumptions), and the run ended with "None is open". Fix: `formalize3/compiler/findings.ts:80-86`: add the failed step's message, and address a path that ends `failed` on an engine error to the compiler.
3. **skill (compiler), high: the deadline paths are dropped without a finding.** `logs/compile.json` notes `path team-part-prepare-desk-unconfirmed-late dropped: ... (WhichTeam:forFacilities > PrepareDesk ends refused)`, and the same for the other four forms. RESULT.md lists them only as notes. Fix: find out in `formalize3/compiler/children.ts` (the `clock` target) why the search settles on `refused`, and raise a `COVER` finding when a deadline of the source has no path.
4. **skill (compiler), medium: a join cannot stop early.** `spawn.missing` fires only once every child has stopped, so the owner's answer could not be expressed, yet the model records it as applied. The writer had doubts (`LOG.md`, Answer 1): "I did not test whether that happens at once or only after the other teams finish." Fix: an option such as `missing.when: "any"` in `formalize3/model.schema.json` and `chart.ts`; until then, `formalize3/writer/GUIDE.md` should say that `missing` waits for all children and that an answer it cannot meet is a departure.
5. **skill (compiler), medium: a spawn takes one process.** `spawn.process` is a single id in `model.schema.json`, which forces the `WhichTeam` switch. Fix: allow a list of `{ process, parameters }`.
6. **skill (compiler), low: generated data does not match the story.** The "missing" request is complete, and the "missing" contract is attached. Fix: `formalize3/compiler/artifacts.ts`: leave out the optional field on a returned request; run one path with the parameter defaults.
7. **skill (compiler), low: computed lists in written files are not checked.** Fix: `formalize3/compiler/simulate.ts`: check the whole evaluated content, not only its fixed text.

There are no `FRICTION:` lines: the driver writes `LOG.md`.

## What the model could not express

- Stated: waiting until the next working day (it waits one day); keeping a team's partial work when the date moves; People Ops doing the escalation by hand.
- Not stated: escalating a refusal at once; three different child processes in one parallel group.
- Lost to the bug in finding 1: a timed survey reminder. The source does not ask for one; the writer had added it after the owner asked for reminders.

## Top three changes to raise the score

1. `formalize3/compiler/chart.ts`: make a deadline's `set` run (finding 1). It caused both `Fix` rounds (C8).
2. `formalize3/compiler/children.ts` with `findings.ts`: generate the child deadline paths, or report their absence (C2).
3. `formalize3/model.schema.json` with `chart.ts`: a join that can stop at the first refusal, and a spawn of different processes (C3, C4).
