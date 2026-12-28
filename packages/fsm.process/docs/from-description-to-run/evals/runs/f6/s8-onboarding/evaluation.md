# Evaluation: s8-onboarding, f6 (Formalize3)

Total: **19 / 24**. C9: not applicable, there are no agent states.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 2 | `validate` prints `valid: Onboarding, Prepare` with one warning, D5 on `Prepare/Contract`. `build` succeeds for both. |
| C2 | 2 | 43 of 43 generated paths pass on both copies, with timers shortened by `compiler/short.ts` (34 with short waits, 9 with short deadlines). Nine of the ten minimum paths are covered. "Missing field once then complete" is not: `check-request-returned` sends a complete request every time. |
| C3 | 2 | Every stage, person and decision of the source has a state, and every row of MAPPING.md matches the chart. Gaps: IT retries after one calendar day, not the next working day (declared); `AwaitNextDay` can hold the escalation back by up to a day (not declared); a declined withdrawal does not come back in `Teams` (declared in RESULT.md). |
| C4 | 2 | People are forms, waits are timers, data decisions are decisions, and children report through shared files (`confirmed/<unit>.md`) that `Teams` joins. Gap: one child type serves three teams, with a generic `confirmation` and a meaningless `handback/facilities.md`. |
| C5 | 2 | Most descriptions are imperatives and most outcomes name cells. Six compiler-made `…Late` outcomes state no fact, for example "What holds when nobody answered SetUpIt is recorded." |
| C6 | 3 | No hand-written trigger code. The layer check finds the CEL tables deterministic over 13,323 cases. Spawn keys are fixed (`prepare-<item>-v<visit>`). The review loop is bounded at 2, and every other loop passes a person. I checked the working-day arithmetic against a calendar: 6,000 comparisons over 3,000 start dates, no mismatch. |
| C7 | 3 | Copies `a` and `b`: for all 43 paths the end, the route, the instance count and every `.md` file are the same. |
| C8 | 3 | `LOG.md`: 3 compiles, 2 checks, 1 fix, 1 question round, no dead end; 460 s machine time without the expert's wait, $1.665. |

## How it was rerun

The library keeps the source's real durations and has no parameter that shortens them, so a path that waits cannot end in the library as it is. I made the shortened copies with `formalize3/compiler/short.ts`, as RESULT.md describes, and ran the frozen `check.sh` on them. In the shortened copies every timer is 1.5 s, so the paths do not test the durations. The `vars` checks pin the computed times, and I checked the arithmetic separately.

I also ran all 43 paths on the library as it is, for 20 to 25 s each: 14 pass (all ending `cancelled` before a timer matters) and 29 print `NOT ENDED`, waiting on the real 2030 dates or the one-day retry, as RESULT.md says they will.

My three probe paths (not added to the work folder):

- Start date and buddy left out, then completed, rating 2 with a follow-up: ends `complete`.
- Payroll answers `registered` without a contract file: asked again with the wrong message, then ends `complete`.
- Withdrawal declined in `Teams`, then answered: does not end, because the form is not offered again.

## Expectations

| Expectation | Result |
| --- | --- |
| Forms, including contract request and follow-up | met |
| Three different children, joined | partly: one child type with three branches |
| Request completed until nothing is missing | met in the chart, not tested with a missing field |
| Two rounds of changes, then sent as it stands and the manager told | met (`email-rounds-bound`) |
| Out of stock: other model, or wait | met; the wait is one calendar day |
| Welcome email by an agent | not used: `WriteEmail` is a People Ops form and `ComposeEmail` builds the file. The source says People Ops writes it, so this is acceptable, but MAPPING.md does not give the reason |
| Escalation five working days before, email three working days before | met, both days are parameters |
| New date recomputes the deadline; cancel ends `cancelled` | met (`escalate-moved-once`, `escalate-cancelled`) |
| Buddy assigned when none is named | met (`assign-buddy-assigned`) |
| Rating of 2 or below leads to a follow-up | met (`follow-up-not-held`, rating 2) |
| Withdrawal before day one, tested during parallel work | met (`teams-cancelled`), except after a decline |

## Hierarchy and agents

`Intake`, `Preparation`, `Email`, `FirstWeek`, `Equipment` and `Contract` are real phases, each with a description, an outcome and declared outputs that its leaves write. `Contract` has the D5 warning. Eight root leaves between `Email` and `FirstWeek` (`AwaitSendDay` to `AwaitDayOne`) belong to no phase.

There are no agent states, so there is no tier or effort to judge, no prompt with a "Where this state sits" section to quote, and no real-agent run.

## What the model could not express

- Different child processes under one join (not declared).
- A wait of one working day, and a deadline on a wait. The first is declared, although `wait.at` with a computed time could have carried it.
- A form for one named person: the buddy's form goes to the role, with the name in the message (declared).
- A withdrawal offered again in `Teams` after a decline (declared by the compiler in RESULT.md only).

## Top three changes to Formalize3

1. `compiler/routes.ts` (and `compiler/findings.ts`): generate the path with a missing field through the send-back, and report a dropped route as a finding. This is the gap in C2.
2. `model.schema.json` `$defs.spawn` (with `compiler/children.ts` and `writer/GUIDE.md`): allow several child processes under one join. This is the gap in C4.
3. `compiler/completeness.ts` and `writer/GUIDE.md`: flag a wait that can outlast the process's deadline, and point to `wait.at` for working days. This is most of the gap in C3.

## Findings

1. **skill, high.** No generated path has a field really missing. In `check-request-returned` the request is complete all three times, while People Ops says "The start date is missing." The two routes that would vary the request (`request-requested-sets`, `-sets-2`) were dropped as "not realizable by the generated data", and that shows only as a note in RESULT.md. My own path with the start date and buddy left out passes, so the chart is right and only the test is missing.
   Fix: formalize3/compiler/routes.ts: when a set-variation route is blocked by a later guard that needs the field non-empty, continue it through the send-back answer (Request with a blank field → CheckRequest:returned → Request complete) instead of dropping it. formalize3/compiler/findings.ts: report a dropped route that leaves a loop untested as a finding, not a note.

2. **skill, high.** A guard over run data gets a wrong re-ask message. When People Ops answers `complete` for a request without a start date, or Payroll answers `registered` with no contract attached, the form says "Fill in the answer: it may not be left blank." The answer was filled in; the missing data is elsewhere. `Escalate` has the same text for a new date that is not later than the present one. Seen in my probe runs (CheckRequest/2, root.3/RegisterContract/2).
   Fix: formalize3/compiler/chart.ts:520-523: do not default to this text when `when` is a CEL string. Raise a finding for the writer when such an answer has no `message`, and say so under `answers` in formalize3/writer/GUIDE.md.

3. **skill, high.** The three teams share one child type, `Prepare`, routed by `PickTeam` on `unit`. The schema's `spawn.process` is a single id, so three different children under one join cannot be written. Consequences: one generic `confirmation` cell stands for an asset tag, a desk number and a registration; every team gets the laptop and contract parameters; `shared/handback/facilities.md` holds the contract path. The limit is not listed as a departure.
   Fix: formalize3/model.schema.json `$defs.spawn`: accept a list of children `{ key, process, parameters, ends }` beside `forEach`, all joined together; emit it in formalize3/compiler/children.ts and chart.ts; describe it under `spawn` in formalize3/writer/GUIDE.md.

4. **skill, medium.** The retry wait ignores the escalation time. `AwaitNextDay` has only `after: 1d`; `Teams` escalates once every child has ended, so a wait begun shortly before `escalateAt` delays the escalation by up to a day. This is not declared. The declared departure (one calendar day, not the next working day) comes from the same gap, although the model already computes working days for `escalateAt` and `sendAt` and `wait.at` could take such a time.
   Fix: formalize3/compiler/completeness.ts: flag a wait in a process whose other steps have a deadline when the wait has none. formalize3/model.schema.json: allow `deadline` on a wait, or an `after` in working days. formalize3/writer/GUIDE.md: say that `wait.at` can hold a computed working day.

5. **skill, medium.** The withdrawal can be offered only once while the teams work. After People Ops declines `withdrawTeams`, the form does not come back (my probe path: answering it again leaves the run waiting on the three teams). The source allows a withdrawal "at any point before day one". RESULT.md declares this; MAPPING.md's departures table does not.
   Fix: formalize3/compiler/chart.ts and compile.ts:504-510: offer the cancel so that a decline does not close it on a spawn step (for example a cancel form with no decline). formalize3/compiler/docs.ts: put compiler-made departures in MAPPING.md too.

6. **skill, medium.** The compiler's `…Late` states have outcomes that state no fact: "What holds when nobody answered SetUpIt is recorded." There are six. The outcome of `RegisterContract` and the cell `confirmation` are also generic.
   Fix: formalize3/compiler/model.ts:910 and 955-956: build the description and outcome from the deadline's `description` and the cells its `set` writes ("confirmation is empty: IT did not confirm in time").

7. **skill, low.** Some path checks tell little. `complete` and `as-given` differ only in the rating (3 or 4). `complete`'s checks also pass on `prepare-attach-contract-attached-twice` (AMBIGUOUS). In `prepare-choose-laptop-switched-twice` the second IT form is not checked for "Linux", and the switch happens twice, so the final model is Mac again. No path checks `laptop` or `contract` inside Prepare (NEEDED).
   Fix: formalize3/compiler/simulate.ts: check in a child's form the cells its message shows, and add `visits` for the child's loops on the shortest path. formalize3/compiler/routes.ts: drop `as-given` when its route equals another path's.

8. **engine, low.** `validate` warns D5 on Prepare/Contract: "shares 0 cells inside and declares 2 outputs and 5 cross it". RegisterContract and AttachContract do share `contractFile`, but it crosses the phase and so is not counted. The writer contested it: "the phase holds a loop of the source".
   Fix: In the D5 rule, count a cell that one leaf of the group writes and another reads as shared, or exempt a group that holds a loop.

9. **scenario, low.** The expectations ask for "three different children" and also say "Not one child type per item". It is unclear whether one `Prepare` type with three branches is wrong or accepted.
   Fix: In scenarios/s8-onboarding/expectations.md, say which shapes get full marks for C4.

`LOG.md` has no `FRICTION:` lines, since the driver writes it; the evidence above comes from the logs and my reruns.
