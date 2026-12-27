# Evaluation: P5 (supervisor over the D compiler), s8-onboarding

Rerun on fresh copies with a frozen copy of the skill's scripts. **Total 17 / 24. C9: pass.**

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate` and `validate --strict`: `valid: Onboarding, Preparation`, no warnings; `check.sh`: `validate: ok; build: ok`, routes ok, cases ok (12886 cases). |
| C2 | 2 | All 22 paths pass in both copies, but they cover 8 of the 10 minimum paths. See "Expected paths". |
| C3 | 1 | Every stage, decision, person and the parallel group is in the chart. Two omissions, both declared as departures: withdrawal "at any point before day one", and every wait. |
| C4 | 1 | Right: people as `asks`, decisions as tables, spawned children and join, results through shared data, deadlines as `at` timers. Wrong: send-back notes reach nobody, no wait is a timer, `PlanRetry`'s result is unused, the hierarchy is nearly flat. |
| C5 | 2 | Imperative descriptions and mostly checkable outcomes. The faults are listed under C5 below. |
| C6 | 3 | No trigger or handler code, only tables. Spawn key `preparation-<item>-v<visit>` is fixed per visit, `skipIf` spares confirmed teams, agent loops have `rounds.max` 3, review rounds are bounded at 2. |
| C7 | 3 | Copies `a` and `b`: all 22 paths have the same result, the same instance count, and byte-identical shared and output Markdown files. |
| C8 | 2 | 5 `compile.ts --check` runs, 3 `check.sh` runs, 631 s machine time, $2.85. One dead end: the first fix round ended `unverified` on a toolchain fault. |
| C9 | pass | `real-completed` with `claude`: `PASS (completed)`. |

## Expected paths (C2)

| expected | path | |
| --- | --- | --- |
| happy | `completed` | pass |
| missing field once, then complete | none | **missing**: "path check-request-incomplete dropped: not realizable by the generated data" (`RESULT.md`, Notes) |
| out of stock, other model | `preparation-confirmed-3` | pass |
| out of stock, wait once | `preparation-confirmed-4` | pass |
| two rounds, then as it stands | `change-rounds-bound` | pass |
| escalation, new date, completion | `tell-new-date-teams-told` | pass, by a declined form, not by the deadline |
| escalation, cancel | `escalate-cancelled` | pass, by a declined form |
| withdrawal during the parallel work | none | **missing**: not modelled |
| low rating with follow-up | `follow-up-item-open` | pass (rating 2, exactly at the threshold) |
| no buddy named | `assign-buddy-assigned` | pass |

I added probe paths on a scratch copy for what no generated path takes. All passed:

- a missing team and laptop, then a complete request (`completed`);
- a missing contract file, supplied by People Ops (`completed`);
- a rating of 2 with the follow-up held at once (`completed`);
- a `confirmBy` already past: all three teams unconfirmed, then escalation (`cancelled`);
- a `confirmBy` that expires while only Facilities is open: `escalation.md` says "Not confirmed: facilities", "Confirmed: it, payroll" (`cancelled`).

So the chart is right on these routes; the generated tests do not show it. My first deadline probe was invalid (the default stand-in row came before mine) and was redone.

## C3: fidelity

- **Withdrawal.** The teams' preparation is the longest stretch before day one, and nothing there can report a withdrawal. The first chance is `ConfirmOffer`, or an escalation. The owner's first answer was that People Ops should be able to cancel at any time; the two fixed points were accepted only "if only the two listed options are possible" (`answers.json`). The question itself offered only what the model could express.
- **Waits.** The email date, day one, the end of the week and IT's next working day are text only. The run asks for "day one" confirmation as soon as the email is marked sent, and for the survey as soon as the buddy confirms.
- Not counted as inventions, because they come from the owner's answers: `TellNewDate`, `WriteCancellation`, `TellCancellation`, `SettleItem`, the end `closedIncomplete`.

## C4: primitives and hierarchy

**Send-back notes are lost (the most serious fault).**

- `CheckRequest` writes `missingNote`, and `FillRequest` lists it as an input, but its form message never shows it. In my probe, `fillRequest#2` has the same text as `fillRequest#1` and blank fields.
- In `change-rounds-bound`, `prepareEmail#2` and `#3` have the same text as `#1`. People Ops see neither the manager's comment nor the current email, and all fields are blank.
- `PlanRetry` returns `retryDate` only as a transition reason; no state reads it. `orderLaptop#2` is identical to `#1`. The departure "The wait until the next working day is told to IT in the reopened order form" is therefore false.
- Cause: `writer/GUIDE.md` says of a decision's `reason` that "a form the branch reopens shows it". The engine does not: the logged form request has no reason field, and `src/views/surfaces.ts:42-79` renders only the message, display blocks and inputs.

**Hierarchy.**

- `WelcomeEmail` is the only composite and a real phase. The other 17 states of `Onboarding` sit at the root, and `Preparation` is flat. The supervisor had grouped `Request`, `TeamWork`, `DayOne`, `Feedback` and `Laptop`; the compiler's checks "dissolved" all five because their steps shared too few cells (`findings.txt`, PHASE lines).
- `WelcomeEmail`'s outcome names `welcome.md` and `managerVerdict`, but its declared outputs hold only `startTime`.
- One child type with a `RouteTeam` router serves the three teams, not three kinds of child. Each team still has its own steps and result.

**Agent states.** Tiers and efforts fit, and neither state names a vendor's model.

| state | tier | effort | judgement |
| --- | --- | --- | --- |
| `Onboarding/PlanDates` | small | low | fits: date arithmetic with clear rules |
| `Preparation/PlanRetry` | small | low | fits, but its result reaches nobody |

`PlanRetry`'s prompt gets its context from its ancestors, not from hand-written text ("Where this state sits", real-agent run):

> - Part of the process Onboarding — Take a new employee from the onboarding request through the teams' preparation and the welcome email to the end of their first week. Expected outcome: The new hire's survey is in, […]
> - Started by its state Onboarding › Prepare — Have IT, Facilities and Payroll each do their preparation, at the same time. Expected outcome: confirmations/<team>.md in the shared data holds the confirmation of each team that confirmed.
> - Process Preparation — Do one team's preparation for the new hire (IT, Facilities or Payroll) and hand back its confirmation. […]

## C5: goals and events

- `CheckRating` `low` reads "The decision read the rating within lowRating": reworded to satisfy the one-fact lint, and unclear.
- The end `cancelled` says the offer was withdrawn or the Head of People cancelled, but the manager giving up also reaches it.
- `MAPPING.md` describes each `notConfirmed` only as a decline ("IT declined to order the laptop"). The source's own reason, the deadline passing, is left out of those rows.

## C9: real agent

- `real-completed`: `PlanDates` ran on `claude-haiku-5-5` and returned `confirmBy` 1899450000000 (2030-03-11 09:00 UTC, five working days before) and `emailDate` 2030-03-13, both correct. `welcome.md` carries the desk number 3-117.
- That path skips `PlanRetry`, so I also ran `preparation-confirmed-4` with `claude`: it passed, with `retryDate` 2026-12-28, the next working day after the run's date.

## The path checks

- Good: `visits` separate the loops, and the ratings 2 and 3 pin the threshold.
- `check.sh`: `AMBIGUOUS preparation-confirmed-2: its checks also pass on preparation-confirmed-3, preparation-confirmed-4`.
- Mostly vacuous: the `vars` and `forms` checks repeat the same sample data on nearly every completed path.
- No path pins the desk number in `welcome.md`, a team's confirmation, or the model reordered after "other". `check.sh` lists 10 such crossings as `NEEDED`, 7 of them parameters of the child.
- `tell-new-date-teams-told` pins the wrong result: the start moves to 2030-04-01, but the stand-in repeats the old dates, and the path expects the forms to show 2030-03-13. Recomputing the dates is untested.
- `settle-item-buddy-replaced` replaces Noor Haddad with Noor Haddad, so it cannot show a replacement.
- `real-completed` checks only the end.

## What the model could not express

- Declared departures: a wait with nobody to answer; a cancel at any moment; a form addressed to one named person; telling the manager without a step of its own.
- Not declared: the reopened forms do not carry their reasons (above).
- The skill already gives a shape for the cancel (`reference/shapes.md`, "Cancel at any point"); the compiler has no step kind for it.

## The boundary between the root and the child

- Sound: all 8 parameters are bound, the ends `confirmed` and `notConfirmed` are both routed, and the shared file is written only on the way to `confirmed`.
- **Withdrawal** falls between the two: the contract tells the part "Not to model […] the withdrawn offer", and the root is only waiting on its children at that time.
- **Failure:** if `PlanRetry` fails its check three times, the child ends `checkFailed` and the root's `childFailed` ends the whole onboarding, instead of counting IT as unconfirmed.
- **After a moved date**, an unconfirmed IT child starts again at `OrderLaptop` with the original model, even if the laptop was already ordered or the other model picked. The assumption is declared, but it asks IT to order twice.
- No path checks any parameter where the child uses it.

## Effort (C8)

- The first fix round ended `unverified` because the compiler did not write `scripted/standins.gen.json`, which `lib/standins.ts` imports (`error P6`). The driver then resumed from Merge.
- `LOG.md`'s call table omits that first 114 s fix call, so its 384 s of agent time is too low. The wall time and the $2.85 include it.
- `RESULT.md` opens with "**Unverified** […] 1 finding(s) below", while `LOG.md` says `verified`.

## Findings

There is no `FRICTION:` line in this folder; the evidence is quoted from its logs and results. Paths are under `alternatives/D-compiler/` unless they start with `reference/`.

1. **high, skill:** reopened forms do not show why they came back. Fix `compiler/chart.ts` to show the reason or note in the message, and correct `writer/GUIDE.md`.
2. **high, skill:** no cancel at any moment. Add an `interrupts` item to `model.schema.json` and `compiler/chart.ts`, using the shape in `reference/shapes.md`, with one path per kind of leaf.
3. **high, skill:** no wait without a person. Add a `wait` step kind to `model.schema.json` and `compiler/chart.ts`, on a date cell, shortened by a parameter in tests.
4. **medium, skill:** the path generator drops routes and never lets a child's deadline pass. Fix `compiler/artifacts.ts` and `compiler/routes.ts`.
5. **medium, skill:** generated checks miss the values that cross a boundary, and one pins stale dates. Fix `compiler/simulate.ts` and `compiler/artifacts.ts`.
6. **medium, skill:** the shared-cells rule dissolves real phases and leaves a flat root. Relax it in `compiler/chart.ts`.
7. **low, skill:** `RESULT.md` contradicts the driver, and the log omits a call. Fix `supervisor/driver.mjs` and the result writer.
8. **low, scenario:** "Not one child type per item" can be read two ways; say whether one routed child type is acceptable.

## The three changes that would have raised the score most

1. `compiler/chart.ts` (with `writer/GUIDE.md`): show the send-back reason on the reopened form (C4).
2. `model.schema.json` and `compiler/chart.ts`: add cancel at any point and real waits (C3, C4, and one of C2's two missing paths).
3. `compiler/artifacts.ts`: generate a blanked optional field and an expired child deadline (the other missing path of C2).
