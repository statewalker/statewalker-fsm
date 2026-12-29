# Evaluation: s8-onboarding, n2 (Formalize3)

Total **18 / 24**. C9: not applicable, the library has no agent state.

Everything was rerun on two fresh copies with a frozen copy of the skill's scripts. The plain `check.sh` stops at its layer gate on both (`LAYERS FAILED`, one `RULE IMPURE` finding), so the paths were then run with `CHECK_LAYERS=0` in copies made by `formalize3/compiler/short.ts`, whose timers pass at once. The library with its real timers does not finish the paths that wait until 2030.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 2 | `validate: ok; build: ok`, with one warning: `D5 Onboarding Onboarding/Sending: "Sending" shares 1 cells inside and 4 cross it`. |
| C2 | 1 | All 30 generated paths pass, but they cover 6 of the 10 minimum paths (table below). |
| C3 | 2 | Every stage, decision, person, wait and parallel group is in the chart, and additions come from the expert's answers. One defect: a team that confirmed during the escalation is asked again when the Head of People keeps the date (below). |
| C4 | 2 | People are asks, data decisions are tables, waits are timers, and results return through shared files. Gaps: one child type switching on `owner` instead of three children; the Head's decision split into two field-less asks over nested children; no agent state for the welcome email and no reason given. |
| C5 | 2 | Descriptions are imperatives and outcomes mostly checkable. Gaps: outcomes and criteria name events the chart does not have (`contractRegistered`, `ratedWell`, `followUpHeld`); one `LateParts` criterion is `provenBy: none` while RESULT.md reports none unproven. |
| C6 | 3 | No imported code; the tables read declared cells and send one event; writes are idempotent; spawn keys are fixed per visit; `emailRounds` is bounded. The `IMPURE` finding is a false positive: `state.enteredAt` is stored in the trigger record. |
| C7 | 3 | A comparison of both copies over all 30 paths (end, child count, shared files): `30 paths 0 differ`. |
| C8 | 3 | LOG.md: 3 `Compile` (validate attempts), 3 `Check` runs, 10 agent calls, 1145 s machine time without the expert's wait, $6.255; no dead end. |
| C9 | n/a | No agent state, so no real-agent path was run. |

## Expected paths

| expected | path | result |
| --- | --- | --- |
| happy path | `completed` (rating 3, not 4) | pass |
| missing field once, then complete | `fill-in-submitted-sets-returned` returns the request, then withdraws the offer and ends `cancelled` | **missing** |
| out of stock, other model | `team-part-pick-model-not-yet-twice` (final `laptop` is Linux) | pass |
| out of stock, wait once | `team-part-pick-model-wait-chosen` | pass |
| two rounds of changes, sent as it stands | `email-rounds-bound` | pass |
| escalation, new date, completion | none | **missing** |
| escalation, cancel | none | **missing** |
| withdrawal during the parallel work | `teams-offer-withdrawn` | pass |
| low rating with follow-up | `follow-up-not-held` (rating 2, declined twice first) | pass |
| no buddy named | none | **missing** |

### Evaluator's probes

These are not in the work folder. They ran on a copy with the pure waits and `Week` shortened, with a start date of 2027-01-04 (check date already past) for the escalations. They check only the end, so `check.sh` marks them `AMBIGUOUS`. All ended as expected:

- new date, then completion; Head of People cancels; the escalation lapses because the teams confirm; the offer is withdrawn during the escalation;
- no buddy named; returned request then completed; low rating.

So the four missing paths are a test gap, not missing behaviour.

### The defect

An eighth probe, continued by hand with `cli answer`: IT confirmed in `root.4.1.1`, the Head answered `withdrawFinish` (move), then declined `newDate` (`dateKept`). `inspect` then showed:

```
root.4.2.1: TeamPart/Laptop/Order (running, TeamPart)
  open: root.4.2.1/Order/order  Order a Mac laptop and create the accounts ...
```

while `shared/confirmed/IT.md` existed. `LateParts/Finish.skipIf` reads `params.assetTag`, fixed when `HeadDecision` was spawned.

## Other expectations

- Met: request form with optional buddy, stock question, contract request, survey, deadlines computed from the start date, escalation at five working days, sending at three, recomputed dates after a move, buddy assignment, follow-up at 2 or below.
- Met: withdrawal is offered on every waiting step before day one and is tested during the parallel work.
- Not met: three different children; an agent state for the email.
- Extra ends `endedEarly` and `endedWithoutSurvey` come from expert answers i8 and i9, so they are not inventions.

## Hierarchy, agents and path checks

- The nine phases of `Onboarding` and two of `TeamPart` are real phases with a description, an outcome and declared outputs. `Sending` is thin (D5).
- There are no agent states, so there is no tier or effort to list and no "Where this state sits" section to quote.
- The path checks are strong: route, visits, children, form texts, files and variables, and `check.sh` printed no `AMBIGUOUS` line for the generated paths. They are unbalanced: 14 of 30 exist to decline a form twice, and none reaches `HeadDecision` or `LateParts`.

## What the model could not express

Departures it states:

1. No holiday calendar; working days are Monday to Friday, UTC.
2. The next working day is counted from the time a step is entered.
3. A form with fields cannot stand beside running children, so move and cancel are two asks and the date comes later.
4. A form goes to a role, not to the named buddy.

Not stated: one spawn step takes one child process, so three different children cannot start together. The library lacks nothing the source asks for in structure, apart from keeping confirmations in the `dateKept` loop.

## Top three compiler, schema and guide changes

1. `formalize3/compiler/children.ts:254` and `compiler/routes.ts`: reach ends that only a child's deadline causes, and leave optional fields blank where a later decision reads them. This should generate three of the missing paths; continuing the `returned` path to completion gives the fourth (C2).
2. `formalize3/model.schema.json` with `compiler/chart.ts`: allow a full form beside a spawn, and several child processes in one spawn (C4). This removes `LateParts` and the loop that has the defect.
3. `formalize3/writer/GUIDE.md` with `compiler/completeness.ts`: a spawn that a loop re-enters reads finished work from `shared`, and a check reports one that reads only `params` (C3).

## Findings

There is no session log, so no `FRICTION:` lines to quote; the evidence is from RESULT.md, the logs and the reruns.

1. **skill, high** (scenario coverage): 4 of the 10 minimum paths are missing: escalation with a new date, escalation cancel, no buddy named, and a returned request that is then completed (fill-in-submitted-sets-returned withdraws the offer instead). RESULT.md: 'Onboarding/Decided:dateMoved: no path takes this decision branch'; 20 path notes say 'dropped: not realizable by the generated data (Teams: TeamPart has no end outside the join)'. The library itself handles all four (evaluator probes x-move, x-cancel, x-nobuddy, x-returned pass).
   - Fix: formalize3/compiler/children.ts:254: a child's deadline is tried only when it is the path's target, so a join's `missing` event whose only cause is a child's deadline (`late`) is never reached. Allow deadline moves when the goal is an end outside the join (`ends: outside`) and no answer reaches one, at a high cost.
2. **skill, high** (paths): BuddyNamed:unnamed has no path because the generator always fills the optional form field with its example ('BuddyNamed sends named, not unnamed'), though a sibling path already leaves FillIn's fields blank to reach `returned`.
   - Fix: formalize3/compiler/routes.ts (~l.415-430, the variants of an answer): vary to blank every field with `required: false` that a later decision reads, not only fields with an `enum`; and let the `returned` path go on to a complete answer and the success end.
3. **skill, high** (library defect): Escalation loses a confirmation. After IT confirmed inside LateParts, the Head of People chose to move and then declined to give a date (`dateKept`): HeadDecision/Working re-enters and root.4.2.1/Order/order asks IT to order the laptop again, although shared/confirmed/IT.md exists. LateParts/Finish.skipIf reads only params.assetTag/deskNumber/contractRecord, fixed when HeadDecision was spawned; the laptop model and contract settled meanwhile are lost the same way. It contradicts expert answer i3 ('Confirmations already given stand') and the model's own departure ('keeping what they confirmed or settled'). Neither the reviewers nor any path saw it.
   - Fix: formalize3/writer/GUIDE.md, **spawn**: a spawn that a loop comes back to takes what is done from `shared[...]` in `skipIf` and `parameters`, never from the process's own parameters. formalize3/compiler/completeness.ts: report a re-enterable spawn whose `skipIf` reads only `params.*` while its child writes a shared file.
4. **skill, medium** (model limit): The Head of People's one decision is split over three processes (HeadDecision, LateParts, TeamPart) and two asks both named and sent as withdrawals (withdrawWorking = cancel, withdrawFinish = move), because 'An ask beside running work carries no fields' (departure 3). The new date is asked after the teams' forms have closed, while withdrawNewDate still says 'The teams keep working until you decide'.
   - Fix: formalize3/model.schema.json (`spawn` step) and compiler/chart.ts: allow a real `form` with `answers` beside a spawn (the engine already takes `asks` and `spawn` in one state); GUIDE.md: use it for a decision taken while work runs.
5. **skill, medium** (primitives): IT, Facilities and Payroll are one child type, TeamPart, that switches on `owner` (TeamPart/Whose). The expectations ask for three different children; Desk carries laptop and contract cells it never uses.
   - Fix: formalize3/model.schema.json `spawn`: a list of { process, parameters } for a fixed group of different children (now one `process` per spawn); GUIDE.md: different work means different child processes.
6. **skill, medium** (primitives): No agent state: the welcome email is a People Ops form (WriteEmail) plus a template (Compose), and MAPPING.md and the departures do not say why. The scenario calls it a natural agent state. The reading is defensible ('People Ops writes the welcome email').
   - Fix: formalize3/writer/GUIDE.md, **agent**: text composed from data the run already holds is an agent draft for a person to review, or the model gives the reason as an assumption.
7. **skill, medium** (report): Renamed events leave stale references and hide an unproven criterion. TeamPart/Register's outcome names `contractRegistered`, Rating's names `ratedWell`, and acceptance names Onboarding/FollowUp.followUpHeld: no event has these names in the chart. LateParts's criterion has provenBy 'none', how 'Finish sends no allFinished', yet RESULT.md says 'Acceptance criteria nothing proves: None'.
   - Fix: formalize3/compiler/chart.ts: apply the event-to-end rename to outcomes, criteria and `provenBy`. compiler/acceptance.ts:proofOf: resolve the model's own join event, and unprovenOf: list `unknown` as well as `none`.
8. **engine, medium** (false positive): check.sh stops before any path with 'RULE IMPURE TeamPart/Laptop/PlanRetry: a rule reads the clock' for `state.enteredAt`. That value is stored in the trigger record (packages/fsm.process/src/core/trigger-records.ts), so a replay reads the same time.
   - Fix: .claude/skills/fsm-process-from-description/scripts/cases.mjs: do not count `state.enteredAt` as a clock read, or make it a warning that does not stop the paths.
9. **skill, low** (phase): validate --strict: 'warning D5 Onboarding Onboarding/Sending: shares 1 cells inside and 4 cross it'. The writer contested it as holding a loop.
   - Fix: formalize3/writer/GUIDE.md: merge a phase that mostly passes its parent's cells on with its neighbour (Sending with Welcome).
