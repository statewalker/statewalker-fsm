# Evaluation: s8-onboarding, f2 (Formalize3)

**Total 20 / 24. C9: not applicable (the process has no agent state).**

How it was rerun: a frozen copy of the skill's scripts and of the compiler, on fresh copies `a` and `b` of the work folder. Three kinds of run:
- **Shortened copies**: `compiler/short.ts <copy> waits|deadlines`, then the skill's `check.sh` on each, twice. This is the compiler's own test method.
- **As shipped**: `check.sh` on `a` itself, timers untouched, 18 s a path.
- **Extra paths** of my own on the shipped library: real timers with past dates, a date that is not a date, a withdrawal declined first.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 2 | `valid:` for both processes and the build succeeds, with one warning: `warning D5 TeamPreparation TeamPreparation/Laptop: "Laptop" shares 0 cells inside and declares 2 outputs and 5 cross it`. The writer contested it (`logs/findings.json`); it is still printed. |
| C2 | 3 | All 10 minimum paths have a file and end as expected; 42 of 42 pass in the shortened copies. See the caveat below. |
| C3 | 2 | Every stage, person, wait and parallel team is in the chart. The gaps are listed below: a withdrawal can be lost, a bad date becomes 1970, the stock wait ignores the deadline. |
| C4 | 2 | Forms, decisions, timers, spawned children and shared-file results are right. The three teams are one child type with a router, "tells the manager" reaches nobody, and four forms use their decline to mean "offer withdrawn" without saying so. |
| C5 | 2 | Goals are imperative and outcomes checkable; composite outcomes come from their leaves. The cancel event's description is an instruction, not a fact, and `AwaitStock`'s goal and outcome disagree. |
| C6 | 3 | No hand-written code. The tables send one event at a time; spawn keys are fixed per visit (`team-preparation-<unit>-v<visit>`); `changeRounds` is bounded at 2; the other loops go through a person or a timer. Layers: `routes: ok`, `cases: ok`. |
| C7 | 3 | The 42 traces of `a` and `b` (steps, visits, children, files, variables, forms) are byte-identical. |
| C8 | 3 | `LOG.md`: 2 `Compile`, 1 `Check`, no fix round, no dead end. 423 s of machine time without the expert's wait, $1.626, 2 agent calls, 1 question round. |
| C9 | n/a | "None: no agent states" (RESULT.md); there is no `prompts/` folder and no `real-*` path. |

## C2: the expected paths

| expected | path | result (shortened, twice) |
| --- | --- | --- |
| happy, rating 4 | `completed` | completed |
| missing field once | `complete-request-request-completed-once` | completed |
| out of stock, other model | `team-preparation-order-laptop-out-of-stock` | completed |
| out of stock, wait once | `team-preparation-choose-laptop-wait-chosen` | completed |
| two rounds, then as it stands | `change-rounds-bound` | completed |
| escalation, new date | `decide-date-date-moved`, and five `*-unconfirmed-elsewhere` paths in which the deadline really passes | completed |
| escalation, cancel | `decide-date-cancelled` | cancelled |
| withdrawal in the parallel work | `prepare-cancelled` | cancelled; `inspect --history` shows root.1 to root.3 `cancelled` and their forms `withdrawn` |
| low rating, follow-up | `follow-up-follow-up-held` | completed |
| no buddy | `assign-buddy-buddy-assigned` | completed |

**Caveat.** The delivered folder does not pass its own `check.sh`: as shipped, 13 of 42 paths pass and 29 are `NOT ENDED`, because the paths wait for real dates in 2027 (or for `1d`). Of the ten rows above, only the two that end `cancelled` pass. I score 3 because only the clock differs, and I confirmed it on the untouched charts: with a past start date and `confirmDaysBefore: -3000`, six paths (`completed`, `change-rounds-bound`, other laptop, follow-up, no buddy, missing field) end `completed` on the real `at` timers. The `1d` stock wait was only seen shortened. RESULT.md says the timers were shortened for the five deadline paths only, not for the others.

## C3: fidelity

1. **A withdrawal can be lost during the parallel work.** If People Ops declines `withdrawPrepare` once, it is never offered again while the teams work. My path (fill the request, decline, then withdraw) is `NOT ENDED`, with `Onboarding/Prepare` still running. The source allows it "at any point before day one". `README.md` ("Waits and cancels") says this closes the offer; `MAPPING.md` does not.
2. **A date that is not a date is accepted.** With `startDate: "next Monday"` the request is judged complete, `Schedule` falls back to 1970 (`startAt: 0`, `confirmBy: -604800000`), all three teams expire at once and the Head of People is asked to move "next Monday". `format: "date"` is not enforced by the form.
3. **The stock wait ignores the team deadline.** `AwaitStock` has only `after: 1d`, so an escalation can come up to a day late. That it waits one day and not to the next working day is a stated departure.
4. **After day one, `SendEmail` and `AssignBuddy` can still cancel.** Neither has a deadline, so an open form declined after the start date ends the run `cancelled`.

Not counted against it: `ReplaceBuddy` and `RecordClose` follow the expert's answers (`buddyUnavailable`, `noSurvey`). The date arithmetic is right: 0 mismatches against a day-by-day count for 3 and 5 working days over 2000 days of weekday starts.

## C4: primitives and hierarchy

- **Children.** The expectations ask for three different children, "not one child type per item". Here `TeamPreparation` serves all three, with a `ChooseTeam` router, one generic outcome and the union of five roles. The confirmations stay distinct (`Laptop asset tag: …`, `Desk number: …`, `Contract registered: …`). MAPPING.md does not explain the choice, nor why the teams and the email's author are people.
- **Tell the manager.** `TellManager` writes `manager-notice.md`; no form or message shows it to the manager.
- **Declines.** `ReturnRequest`, `WriteEmail`, `SendEmail` and `AssignBuddy` treat a decline as "offer withdrawn", and their messages do not say so. Someone who declines to write the email cancels the hire.
- **Hierarchy.** `Request`, `Email`, `Survey`, `Laptop` and `Contract` are real phases, each with a goal, an outcome and `outputs` its leaves write. `Laptop` is a loop more than a data scope (D5).
- **Agent states, tiers and prompts.** None, so there is no tier or effort to list and no "Where this state sits" section to quote. The expectations call the welcome email a natural agent state; the source says People Ops writes it, so a form is defensible.

## The path checks

- They are strong overall: routes, visits, form texts, file contents, variables and child counts, each computed by the replay. `change-rounds-bound` pins three visits and the manager's notice; `order-laptop-out-of-stock` pins `Linux` in `shared/settled/it.md`.
- `cancelled` is `AMBIGUOUS` (it also passes on `fill-request-cancelled-asked-again`): its only check is `FillRequest:cancelled`.
- Most form checks (`writeEmail#1`, `meetBuddy#1`) are the same on every completed path and distinguish nothing.
- No path takes the fifth arm of `CheckRequest`, a missing laptop choice; arms 1 to 4 are covered.
- `check-request-incomplete-arm-*` send `startDate: "some text"`, or a note saying "The team is missing" whichever field is missing. The first hides C3 item 2.
- `unproved`: the withdrawals at `ReviewEmail` and `AwaitDayOne` are never played.

## What the model could not express

Stated departures: a form for one particular person (the buddy), a child resumed after its deadline, the next working day counted from an answer.

Not stated:
- different child processes spawned together (`spawn.process` is one id);
- a cancel offered again beside running children;
- a message to a person that needs no answer;
- a deadline over a whole phase or a wait.

## Findings

This work folder has no skill session, so there are no `FRICTION:` lines to quote. `skill` here means the compiler, its schema or the writer's guide.

| target | severity | finding | fix |
| --- | --- | --- | --- |
| skill | high | Declining the withdrawal once during the parallel work removes it for the whole step. | `formalize3/compiler/chart.ts` (`offeredAgain`, `withdrawAsk`): beside children, offer a form that cannot be spent by a decline, or run the cancel beside the step; add the decline-then-withdraw path in `compiler/artifacts.ts`; list the limit in MAPPING.md through `compiler/docs.ts`. |
| skill | high | Three different teams are forced into one child type with a router. | `formalize3/model.schema.json` (`$defs/spawn`): let a spawn list several processes, each with its parameters; compile it in `compiler/chart.ts` and `compiler/children.ts`; say in `writer/GUIDE.md` that teams doing different work are different children. |
| skill | high | A start date that is not a date becomes 1970 and escalates every team. | `formalize3/compiler/chart.ts`: a `format: date` field gets a rule that asks again when the text is not a date; `compiler/artifacts.ts`: sample such a field with a date, never "some text". |
| skill | medium | The delivered folder fails its own `check.sh` (29 of 42 `NOT ENDED`), and RESULT.md does not say most paths ran on shortened timers. | `formalize3/compiler/compile.ts` (the report): say which paths ran shortened and how to rerun them; better, make the waits parameters the paths can shorten. |
| skill | medium | A decline silently means "offer withdrawn" on four forms, two of them after day one too. | `formalize3/compiler/chart.ts` (`formAsk`): when a decline goes to the cancel's end, say so in the message; `compiler/findings.ts`: report such a form that can stay open past the cancel's `before`. |
| skill | medium | "Tells the manager" is a file nobody is shown. | `formalize3/writer/GUIDE.md`: telling a named person is a form they acknowledge, or a stated departure. |
| skill | medium | The stock wait has no deadline, so the escalation can be a day late. | `formalize3/model.schema.json` and `compiler/chart.ts`: let a `wait` carry the `deadline` a form has. |
| skill | low | The cancel's event description is an instruction ("Cancel the onboarding because…"). | `formalize3/model.schema.json` (`cancel.description`) and `writer/GUIDE.md`: ask for the fact ("People Ops recorded that the offer is withdrawn."). |
| skill | low | The missing-laptop arm of `CheckRequest` has no path. | `formalize3/compiler/routes.ts` and `artifacts.ts`: cover every arm of an `\|\|`, or note the one left out. |
| engine | medium | A form's `format: "date"` is not enforced: "next Monday" is accepted. | Check `format` when an answer is validated, or warn in `cli validate` that it is not checked. |
| scenario | low | "Not one child type per item" does not say whether one type with a router loses points. | State it in `expectations.md`. |
