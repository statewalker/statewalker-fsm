# Evaluation: D4, s8-onboarding (alternative D, the compiler)

Total **19 / 24**. C9 does not apply: the library has no agent state. Everything was rerun with a frozen copy of the skill's scripts on two fresh copies; eight extra probe paths of the evaluator's own ran on a third.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `valid: Onboarding, Preparation`, no warnings; `validate: ok; build: ok` on both copies. |
| C2 | 2 | All 21 session paths pass. 9 of the 10 minimum paths are covered; withdrawal during the parallel work is not (table below). |
| C3 | 1 | Stages, people, decisions and the three-way split are all there. Two omissions: withdrawal at any point, and the waits (IT's next working day, the send day, the end of the week). Both are declared as departures, but the engine supports both. |
| C4 | 2 | People are `asks`, decisions are event tables, the teams are spawned children joined through `confirmations/<team>.md`, and the five-day deadline is a real `at` timer. Faults: three waits are not timers, a child's withdrawal does not reach its parent, WeekEnd declares no outputs. |
| C5 | 2 | Imperative descriptions, mostly checkable outcomes. `unconfirmed` merges expiry, decline and withdrawal; the root outcome's "the survey is in" is false after `surveyDeclined`. |
| C6 | 3 | CEL tables only, no imports; spawn keys fixed per visit (`preparation-<item>-v<visit>`); the one source bound, `changeRounds`, holds at 2; every other loop passes through a person. |
| C7 | 3 | All 21 traces are equal between the copies (ids and times normalised), as are the instance counts. |
| C8 | 3 | 3 validate attempts (`compile.ts --check`), 3 check runs, 10.4 min machine time (638 s less 15 s for the expert), no dead end. |
| C9 | n/a | No agent states. |

## Expected paths

| expected | path | result |
| --- | --- | --- |
| happy | `complete` (rating 3, not 4) | PASS |
| missing field, then complete | `complete-request-completed` (two returns) | PASS |
| out of stock, other model | `preparation-confirmed-3` | PASS |
| out of stock, wait once | `preparation-confirmed-4` (asked again at once, no wait) | PASS |
| two rounds, then sent as it stands | `change-rounds-bound` | PASS |
| escalation, new date, completion | `tell-teams-teams-told` (by a decline, not the deadline) | PASS |
| escalation, cancel | `escalate-cancelled` (by a decline) | PASS |
| withdrawal during parallel work | none | **missing** |
| low rating, follow-up | `follow-up-follow-up-dropped` | PASS |
| no buddy named | `assign-buddy-assigned` | PASS |

## Evaluator's probes

| probe | result |
| --- | --- |
| start date three days off, escalation, date moved to 2030-04-01 | PASS `complete`: the deadline fires and is recomputed |
| the same, cancelled | PASS `cancelled` |
| signed contract attached from the start | PASS `complete` |
| rating 1, follow-up held first time | PASS `complete` |
| withdrawal on AttachContract, other teams confirm, Head of People cancels | PASS `cancelled`; the escalation form shows only "payroll: NOT confirmed" |
| withdrawal on AttachContract alone | **NOT ENDED**: orderLaptop and prepareDesk stay open |
| `{offerWithdrawn: true}` alone on writeWelcome | **REFUSED**: startTime, receptionContact, schedule required |
| `{offerWithdrawn: true}` alone on attachContract | **REFUSED**: contract required |

The working-day formula for `confirmBy` matches a day-by-day count for every weekday start over two weeks at 1, 3, 5, 7 and 10 days.

## Hierarchy, context and agent tiers

- `Welcome` is a real phase: description, outcome, `outputs` (`welcome.md`, `changes`) written by its leaves.
- `WeekEnd` is a real phase, but declares `rating` and `comment` as private `cells` and no `outputs`, though the root lists them as its outputs. At run time the values do reach the root instance (snapshot: `/variables/rating 2`).
- Agent states: none, so there is no tier or effort to judge and no "Where this state sits" section to quote (no agent prompt exists). The expectations call the welcome email a natural agent state; the source gives it to People Ops, and a form plus a composing handler serves it, so no point was taken.

## Path checks

- Routes, visits, forms and files pin most paths well.
- `preparation-confirmed` and `preparation-confirmed-5` have the same answers as `complete`: one run three times. Both are AMBIGUOUS.
- `tell-teams-teams-told` has no children check, although sparing confirmed teams is what it should prove (5 children in the run). Six of its answers are never played. Its `confirmations.md` check, "# Confirmations", matches any content.
- No path expires a deadline.

## What the model could not express

Declared departures:
1. Withdrawal while another person's form is open.
2. IT's retry on the next working day.
3. The send day, day one and the end of the week.
4. A form for one named person (buddy, new hire): addressed as a role, with the name in the message. Harmless.

1 to 3 are limits of the compiler's model, not of the engine: `reference/shapes.md` ("Cancel at any point") and `reference/waits.md` give shapes for them.

Not declared: the withdrawal box cannot be answered alone; `AttachContract`'s withdrawal reason is lost before the Head of People; `AssignBuddy` still offers the withdrawal after the buddy declines on day one.

## Top three compiler changes

1. **Cancel at any point** (`alternatives/D-compiler/model.schema.json`, `compiler/chart.ts`, `compiler/routes.ts`): a process-level `cancelAnytime` compiled to a withdraw form on every waiting leaf. Would raise C2, C3 and C4.
2. **A `wait` step kind** (`alternatives/D-compiler/model.schema.json`, `compiler/chart.ts`, `writer/GUIDE.md`): a timer leaf, with a parameter the paths shorten. Would raise C3 and C4.
3. **Per-answer required fields, and paths that answer minimally** (`alternatives/D-compiler/compiler/chart.ts`, `compiler/artifacts.ts`): makes the withdrawal box usable and stops the generated paths hiding it.

## Findings

The run has no `FRICTION:` lines; the closest is the writer's last message (`logs/d/fix-transcript.txt`): "The model can't stop the process while only another team's or the manager's form is open."

1. **skill, high**: Offer withdrawn 'at any point before day one' is only partly modelled. IT, Facilities, Payroll and manager forms offer no withdrawal, and one recorded in Preparation/AttachContract ends that child `unconfirmed`: the other two children keep waiting (probe withdraw-parallel-alone: NOT ENDED, orderLaptop and prepareDesk open), then the Head of People is asked to move or cancel with 'payroll: NOT confirmed' and no word of the withdrawal. The owner's answer asked for any moment. The departure says it cannot be expressed; the skill's reference/shapes.md ('Cancel at any point') gives a shape for it: a small withdraw form beside every leaf that stays active.
   Fix: alternatives/D-compiler/model.schema.json + compiler/chart.ts: a process-level `cancelAnytime: { role, event, until }`, compiled into a second `withdraw<State>` ask on every waiting leaf (forms and the spawn) before `until`, first rule in each event table, routed to the named end; compiler/routes.ts: one generated path per kind of leaf withdrawn; writer/GUIDE.md: name it, and remove this case from what counts as a departure.
2. **skill, high**: Waits with nobody to answer have no step kind, so three waits of the source are form text only: IT's retry the next working day (PickLaptop waitPicked goes straight back to OrderLaptop), the send three working days before the start (SendWelcome opens at once), the survey at the end of the week. The engine has timers (`after`, `at`; reference/waits.md), and this chart already uses `at` for confirmBy.
   Fix: alternatives/D-compiler/model.schema.json, compiler/chart.ts, compiler/routes.ts: a step kind `wait` with `until` (a CEL epoch-ms expression over cells and parameters) or `after`, compiled to a leaf with a timer, its length a parameter the generated paths shorten; alternatives/D-compiler/writer/GUIDE.md: use it, and drop 'a pure wait' from the departures list.
3. **skill, medium**: A withdrawal box inside a questions form cannot be used alone: the form's other fields stay required. Probes: `{offerWithdrawn: true}` on writeWelcome is refused ('startTime is required; receptionContact is required; schedule is required'), on attachContract 'value.contract is required'. ReturnRequest and AssignBuddy have the same schema. Every generated path hides it by filling all fields.
   Fix: alternatives/D-compiler/compiler/chart.ts: when a form has an answer whose `when` does not use its required fields, make those fields optional in the schema and require them in the other answers' rules; alternatives/D-compiler/compiler/artifacts.ts: answer a branch with only the fields it needs; alternatives/D-compiler/writer/GUIDE.md: say so under `form`.
4. **skill, medium**: No generated path lets a deadline expire: `Prepare:teamMissing` is reached only by IT declining. RESULT.md does not list it as unproved, because check.sh prints pairs by event name and `unconfirmed` is shared by expiry and decline. The deadline itself works: probes deadline-moved and deadline-cancel (start date three days off) pass.
   Fix: alternatives/D-compiler/compiler/routes.ts (childCovering, usable) and compiler/artifacts.ts: for a spawn passing a computed deadline, generate one `missing` path by expiry, with a date cell near now; .claude/skills/fsm-process-from-description/scripts/check.sh: substitute an ISO date form of $NOW in path files.
5. **skill, medium**: Paths repeat and miss checks. preparation-confirmed and preparation-confirmed-5 have the same answers as complete (three identical runs; both AMBIGUOUS). tell-teams-teams-told omits the children count, so nothing pins that confirmed teams are spared (the run made 5 children: 3, then IT only, twice); its answers 7-9 and 12-14 are never played, silently. preparation-confirmed-3 does not check that the second order asks for Linux.
   Fix: alternatives/D-compiler/compiler/artifacts.ts: drop a child path whose answers equal a kept path's; evaluate `skipIf` to answer only the spawned items and to emit `children`; add `forms` checks for child forms (root.1/orderLaptop#2).
6. **skill, low**: WeekEnd declares rating and comment as its own `cells` and no `outputs`, though they are the root's outputs: compiler/chart.ts composite() counts a cell as leaving a phase only if a step outside reads it, never when it is a process result.
   Fix: alternatives/D-compiler/compiler/chart.ts composite(): also push a cell to `outs` when an inner step writes it and `results` includes it, and do not redeclare it in `cells`.
7. **skill, low**: Events and goals: `unconfirmed` stands for expiry, decline and withdrawal; the root outcome says 'the survey is in' though surveyDeclined also ends complete; `complete` names both a full request (CheckRequest) and the end. AssignBuddy still offers the withdrawal when reached from Meet's decline on day one, after the source's limit.
   Fix: alternatives/D-compiler/writer/GUIDE.md: one event per cause even with one target; compiler/model.ts --check: warn when an event name equals an end's but its step routes it inside, and when an end's description contradicts the root outcome's facts.
