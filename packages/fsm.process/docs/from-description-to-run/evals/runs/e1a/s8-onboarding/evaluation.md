# Evaluation: s8-onboarding, run e1a (Formalize3)

Total **19 / 24**. C9: not applicable (the process has no agent states).

The library was compiled from `model.json`. It was rerun on two copies (`a`, then `b`) with a frozen copy of the skill's scripts.

**How it was rerun.** The library keeps its real dates (2027), so plain `check.sh <copy>` waits on the clock: a plain run of all paths was stopped by the evaluator before it finished. In a plain sample of three paths (`CHECK_LIMIT=15`), `cancelled` and `prepare-teams-cancel-asked` pass and `complete` is `NOT ENDED` at `SendTime`. `RESULT.md` ("Shortened timers") says so. The full reruns therefore used `formalize3/compiler/short.ts <copy> <out> waits|deadlines`, which changes only the timers, then the frozen `check.sh`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 2 | `valid:` for all three processes and the build succeeds. One warning, in plain `validate` too: `D5 TeamPreparation/Laptop ... a group this wide hides no data`. |
| C2 | 2 | 38 of 38 shipped paths pass (31 `waits`, 7 `deadlines`), in both copies. 9 of the 10 minimum paths are covered. Missing: escalation with a new date, then completion. |
| C3 | 2 | Every stage, person, decision, wait and team is in the chart. Two gaps in what the source asks; see below. |
| C4 | 2 | People are forms, waits are timers, results return through shared data. The three teams share one child type, and the root is flat; see below. |
| C5 | 2 | Imperative descriptions, outcomes that name cells. `cancelAsked` states a false fact on five People Ops forms; see below. |
| C6 | 3 | Event tables only, no handler code. Spawn keys are fixed per item and visit (`"team-preparation-" + item + "-v" + state.visit`). The email loop is bounded at 2. The compiled five- and three-working-day arithmetic matches an independent calculation on 400 consecutive start dates, weekends included. |
| C7 | 3 | 38 traces (end, steps, visits, children, files, vars) and 137 files compared between `a` and `b`: 0 differences. |
| C8 | 3 | `logs/metrics.json`: 2 `Compile`, 1 `Check`, 2 writer calls, 591 s of machine time without the expert's wait, $2.356. No dead end; one finding contested. |

## Expectations

| Expected | Result |
| --- | --- |
| Happy path | `complete` passes (rating 3) |
| Missing field once, then complete | `complete-request-completed-once` passes |
| Out of stock, other model | `team-preparation-ask-model-cannot-confirm-twice` passes (it also declines twice first) |
| Out of stock, wait once | `team-preparation-ask-model-wait-picked` passes |
| Two rounds of changes, then sent as it stands | `email-rounds-bound-went-as-it-stood` passes, but ends `cancelled`: People Ops declines `tellManager`. No shipped path takes rounds spent, manager told, `complete`. The evaluator's own path for it passes. |
| Escalation, new date, completion | **No path.** The evaluator's own path passes (below). |
| Escalation, cancel | five `...-deadline-passed-late-...` paths pass |
| Withdrawal during the parallel work | `prepare-teams-cancel-asked` passes, before any team has confirmed |
| Low rating with follow-up | `follow-up-follow-up-put-off` passes (rating 2) |
| No buddy named | `assign-buddy-buddy-assigned` passes |

The end is named `complete`, not `completed`; not counted.

### Extra runs by the evaluator

- **Moved date:** the IT deadline passes, Escalate moves the date to 2027-04-05. Only IT is asked again (4 `TeamPreparation` children in all) and the run ends `complete`. So the chart is right and only the path is missing.
- **Rounds spent, manager told:** ends `complete`.
- **Withdrawal after IT confirmed** (driven with `cli start` and `answer`): the two running children are cancelled, one `UndoPreparation` child is spawned for IT, and the run ends `cancelled`. A first attempt as an answers file failed (`UndoPreparation: 0, expected 1`) because the runner answered the withdrawal before IT; that was the path's order, not the chart.
- **Withdrawal declined in `PrepareTeams`, then wanted:** `NOT ENDED`. Only the three team forms are open; the withdrawal form is gone.

## C3: fidelity

- "Cancelled if the offer is withdrawn **at any point** before day one" does not hold in `PrepareTeams` (`Onboarding/process.fsm.json:1358`, form at 1466). Once People Ops declines `withdrawPrepareTeams`, the withdrawal cannot be recorded until the next step that waits, possibly weeks later. `RESULT.md` discloses this; `MAPPING.md`'s departures do not.
- "IT tries again the **next working day**" is a fixed `1d` (`TeamPreparation/process.fsm.json:609`), weekends included. Disclosed as a departure.
- `UndoPreparation` and `ReplaceBuddy` are not in the source. They come from the expert's answers (`undoWork`, `buddyAbsent`) and are marked `(assumed)`, so they are not counted as inventions.

## C4: primitives and hierarchy

- `Request`, `Preparation`, `WelcomeEmail` and `Survey` are real phases, each with one purpose, a description, an outcome and outputs its leaves write.
- The other 11 of the root's 15 children are flat. `SendTime`, `SendEmail`, `HowItWent` and `TellManager` are one sending phase; `BuddyNamed` to `WeekEnd` are the buddy and the first week. The source has a "First week" section the chart does not show.
- `TeamPreparation` is one child type for three teams. `WhichTeam` switches on `owner`; every child takes every team's parameters (Facilities receives `laptop` and `contractFile`) and all share one outcome. The expectations ask for three different children, each with its own outcome.
- `Laptop` declares one output while six cells cross its border (D5).
- The welcome email is a People Ops form, true to "People Ops writes the welcome email". `MAPPING.md` does not say why no agent drafts it.

**Agent states:** none, so there is no tier or effort to judge and no "Where this state sits" prompt to quote.

## C5: goals and events

On `ReturnRequest`, `WriteEmail`, `SendEmail`, `TellManager` and `AssignBuddy`, declining the form sends `cancelAsked`, "People Ops recorded that the offer is withdrawn", and the teams undo their work. None of those messages says so. `AssignBuddy` asks only "No buddy was named for ... Assign one from the team ..."; someone who declines because nobody is free cancels the onboarding.

## Path checks

- Most paths pin their route, visits, forms, files, variables and child counts.
- `AMBIGUOUS complete`: its checks also pass on three other paths, because it pins visits in `root.1` (IT) only, not in `root.2` and `root.3`.
- `cancelled` checks its route only.
- `prepare-teams-cancel-asked` checks `UndoPreparation: 0` but neither that three team children had started nor that they stopped. No path withdraws after a team confirmed in that stage.
- In the email-round paths, `writeEmail#2` and `#3` do not check that the manager's change notes are shown, only name, date, desk and time.
- `dateMoved` has no path and no case (`NO CASE Onboarding/Preparation/Escalate`).

## What the model could not express

Declared: a wait until the next working day; a deadline on a wait; a form addressed to one named person rather than a role; a cancel offered again while children run.

Declared but not a limit of the model: the missing moved-date path. It is a gap in the path generator.

Not declared as a departure in `MAPPING.md`: the lost withdrawal, and that declining an ordinary People Ops form means the offer is withdrawn.

## Findings

There are no `FRICTION:` lines (no skill session). `skill` findings here target the Formalize3 compiler and guide, under `packages/fsm.process/docs/from-description-to-run/formalize3/`.

1. **High, skill.** A withdrawal declined during parallel work is lost. *Fix:* `compiler/chart.ts` (`offeredAgain`, `withdrawAsk`): for steps with children or timers, omit the re-ask only if the form cannot be declined; otherwise keep it open, or treat the decline as no answer. Add the case to `askedAgain` in `compiler/artifacts.ts`.
2. **High, skill.** Declining an ordinary form of the canceller cancels the run. *Fix:* `compiler/model.ts` (`placeCancel`): always add the separate withdraw form, also on the canceller's own forms. In `writer/GUIDE.md` line 15, remove "The forms of the one who may cancel take it as their decline".
3. **High, skill.** No path for the moved date, though the route works. *Fix:* `compiler/artifacts.ts`, with `compiler/children.ts`: where a child's deadline path strays to a person's step, make one path per answer of that step (here `dateMoved` and `headCancelled`) and follow each to an end.
4. **Medium, skill.** Three different teams became one child type with a switch. *Fix:* `writer/GUIDE.md`: work that differs by owner is one process per owner. This needs `model.schema.json` and `compiler/chart.ts` to let one spawn step start several processes.
5. **Medium, skill.** Flat root. *Fix:* `writer/GUIDE.md`: the source's sections become phases; `compiler/completeness.ts`: a finding when the root has more than about 8 leaves beside its phases.
6. **Medium, skill.** Weak checks on `complete`, `cancelled`, `prepare-teams-cancel-asked` and the email rounds. *Fix:* `compiler/artifacts.ts`: pin visits for every child, the child count at a cancel, and the change notes in the revision form.
7. **Medium, engine.** `after` takes only a fixed length, so "the next working day" cannot be said. *Fix:* give rules the time of the event, so a rule can compute an `at` cell.
8. **Low, skill.** The shipped library cannot be checked with the skill's `check.sh` alone. *Fix:* `compiler/compile.ts`: take the time unit from a parameter the paths set, or ship the shortened copies' command as a script in the work folder.
9. **Low, scenario.** "Not one child type per item" does not say whether one type with a switch on the team is acceptable. *Fix:* say so in `expectations.md`.

## Top three changes

1. `compiler/model.ts` and `compiler/chart.ts`: a separate withdrawal form on every step before day one, one that survives a decline (C3, C5).
2. `compiler/artifacts.ts`: one path per answer after a child's deadline (C2).
3. `writer/GUIDE.md`, with `model.schema.json` and `compiler/chart.ts`: one process per team, and phases from the source's sections (C4).
