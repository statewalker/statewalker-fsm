# Evaluation: s8-onboarding, run C2 (alternative C, three roles)

I am a fresh-context evaluator and reran everything. I used a frozen copy of the skill's scripts (`/tmp/claude-0/s/123476035823/scratchpad/eval/C2/s8-onboarding/scripts`), two copies of the work folder (`…/a`, `…/b`) and the CLI `packages/fsm.process/scripts/cli.mjs`.

**Total 19 / 24. C9: not applicable (there are no agent states).**

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `a/logs/check/validate.txt`: `valid: Onboarding, Preparation`, no warnings. Build ok: `Onboarding 9af9efdc…`, `Preparation 1098a844…`. The session's `validate --strict` also gave 0 errors and 0 warnings (RESULT.md:98). |
| C2 | 1 | Of the minimum paths, 2 are run and pass, 4–5 are proved only by the layers, and 3 are covered by neither (details below). |
| C3 | 2 | Every stage, decision, person, wait and parallel group is in the chart. The inventions: wording in the cancellation notices ("People Ops will contact you", "the plans for the first week"; I saw it in `c/.home/hand-escalate-move/.../outbox/cancellation-new-hire.md`), and an optional reference field on Payroll's form (RESULT.md:59). A moved start date is not passed to the teams' open forms (Reviewer, RESULT.md:345). |
| C4 | 2 | People are `asks`, data decisions are table rules, waits are `at` timers, and children publish to shared data. Faults: the three teams are one generic child, `Preparation`, with a `part` switch (`ChoosePart`), where three different children were expected. The chart is flat: no composite over the steps before the start date, so the withdrawal is copied as a separate form into 8 states. The welcome email is a form for a person, not an agent state (MAPPING.md:25 gives the reason). |
| C5 | 3 | Descriptions are imperatives ("Review the welcome email before the send date."). Outcomes are checkable ("approved is true, or requestedChanges says what to change and changeRounds counts it, or the clock has reached sendAt"). Each event description names one fact. MAPPING.md's "Goals" section ties the root outcome's parts to the leaves that produce them. There are no composites to judge. |
| C6 | 3 | There is no handler code: every leaf is an events table, and nothing imports anything. Spawn keys are fixed (`"part-" + string(item)`). `changeRounds` goes up only in the `set` of the `changesRequested` event, so it counts each event once. Every loop goes through a person (IT/manager, Head of People, People Ops). Smell: timer-only leaves carry a dummy rule, `"when": "false"`. |
| C7 | 3 | Copies a and b gave the same 17 result lines (`diff` of the PASS/FAIL/REFUSED/NOT ENDED lines: same). For the three passing paths, both copies had 4 `Preparation` children and the same shared files (content md5 `a79c65ce…`, `8e998226…`, `fcf5a279…`). |
| C8 | 2 | `logs/metrics.json`: wall time 2290 s, the expert waited 33 s, so machine time is 2257 s (≈ 38 min); 7 agent calls; `reworkCalls: 0`. The Designer ran `check-c.sh` 4 times, which counts as 4 validate attempts (RESULT.md:5). One of those runs was cut off by the 580 s limit, which wasted part of a run. |
| C9 | n/a | No agent states (MAPPING.md: "No agent state, so no prompts, no stand-ins and no fakes"). So there are no tiers or efforts to list and no "Where this state sits" prompt to quote. |

## C2 in detail

I reran check.sh on copy a. It stopped first with `LAYERS FAILED: a route or rule finding above (ROUTE/RULE lines); the paths did not run`, caused by the RULE NO CASE/GAP lines on the timer-only leaves and on PrepareStart. Rerun with `CHECK_LAYERS=0`:

```
PASS       smoke-Onboarding-complete (complete)
PASS       smoke-Onboarding-cancelled-5 (cancelled)
PASS       smoke-Onboarding-cancelled-12 (cancelled)
REFUSED    smoke-Onboarding-cancelled-4 / -6 / -10 (refused: gone: surface deleted: an answer breaks the form's schema)
FAIL       smoke-Onboarding-cancelled-2, -13 (route … not found)
NOT ENDED  smoke-Onboarding-cancelled, -3, -7, -8, -9, -11, complete-2, -3, -4
AMBIGUOUS  smoke-Onboarding-cancelled-12: its checks also pass on smoke-Onboarding-cancelled-13, smoke-Onboarding-cancelled-2
```

| expected path | session's coverage |
| --- | --- |
| happy (approved first time, rating 4) | **none**. No covering route reaches `complete` through `approved`. The only passing `complete` path goes through `sendDateReached` (the email unapproved) and a rating of 1 |
| missing field once, then complete | layers only: route 2 `CheckRequest:returned → CompleteRequest:completed → CheckRequest:returned …` and the cases `CheckRequest:returned`, `CompleteRequest:completed`. The smoke paths `cancelled` and `-8` are NOT ENDED because they share a complete parameter set |
| out of stock, then other model | **none**. `ChooseLaptop:otherModelPicked` is only a rule case; `static.txt` lists no Preparation routes |
| out of stock, then wait once | run as a side effect of `smoke-Onboarding-complete`, which passes. Root.1's history: `outOfStock → waitChosen → planned → nextWorkingDay → SetUpEquipment:2`, done twice. The path checks none of it |
| email: two rounds, then sent as it stands | layers only, and weakly: the route has `WriteWelcomeEmail:lastChangeMade` on the first visit, which can't happen. `cancelled-2` and `-11` fail |
| escalation with a new date, then completion | **none**. `DecideEscalation:startDateMoved` is a rule case only, with no route |
| escalation cancel | layers only: route `PrepareStart:cancelledByHead` plus its case. `cancelled-9` is NOT ENDED because the escalation form gets no answer |
| withdrawal during the parallel work | layers only: route `PrepareStart:offerWithdrawn` plus the case `WaitConfirmationDeadline:offerWithdrawn`. `cancelled-7` is NOT ENDED |
| low rating with a follow-up | **run, passes**: `smoke-Onboarding-complete` (`CheckRating:followUpNeeded → HoldFollowUp:complete`) |
| no buddy named | layers only: routes `CheckBuddy:notNamed → AssignBuddy:…` plus the cases. `cancelled-3` and `-13` fail because the shared parameters name a buddy |

Two are run and 4–5 are proved by the layers, so 6–7 of 10 are covered: at least half, but less than ¾. Score 1.

The library itself handles the cases that were not run. I wrote two hand paths in a scratch copy (`…/c/paths/`), outside the repository:

- `hand-withdraw-parallel` (withdrawPreparation answered during PrepareStart): **PASS (cancelled)**.
- `hand-escalate-move` (a deadline passes with no confirmation, the date is moved, the new deadline passes, then cancel): **PASS (cancelled)**, with the history `deadlineReached → startDateMoved → SetDeadline:2 → deadlineReached → cancelledByHead`.

All the failures come from how the paths are generated.

The path checks themselves are weak. They pin only the root route and its visits: no child route, no variable, no file. paths-needed reports `28 crossings, 0 covered, 28 no path checks`, and one path is AMBIGUOUS.

## Expectations

- **Forms:** the request (the start parameters, then `CompleteRequest` asked until complete) ✓; the email review ✓; the IT stock choice ✓; the Head of People's decision ✓; the survey (rating bounded 1–5, comment) ✓; Payroll asking People Ops for the contract (`ProvideContract`) ✓; the follow-up held ✓.
- **Parallel work:** the three teams are spawned together and joined (`children.all(… end in ["confirmed","allConfirmed"])`), and each team writes its own confirmation file ✓. But they are one child type with a part switch ✗, which expectations.md rules out.
- **Loops:** request completion ✓; email review bounded by `maxChangeRounds` 2, then sent unapproved with `outbox/welcome-unapproved.md` ✓; IT's wait until the next working day, shortened by `testStepMs` ✓.
- **Agent work:** none. The welcome email is a form for a person, and MAPPING.md says why (partial).
- **Deadlines:** `SetDeadline`/`WaitConfirmationDeadline` (five working days before the start) and `sendAt` (three working days before), computed from the parameters and the holidays ✓. The test paths shorten them ✓.
- **Escalation:** a new date loops back to `SetDeadline`, which recomputes the deadline ✓; cancel ends `cancelled` ✓.
- **Buddy:** `CheckBuddy` decides from the data, and People Ops assigns one (`AssignBuddy`) when none was named ✓.
- **Survey:** a rating of 2 or below opens the follow-up, otherwise the run ends `complete` ✓.
- **Withdrawal:** a withdraw form is open in every waiting state before day one, and in the watch child during the parallel work ✓. No session path tests it during the parallel work ✗.
- **Ends:** `complete` and `cancelled` ✓ (the source's wording for `completed`).

## The expert's answers

| id | honoured? |
| --- | --- |
| q1 | Yes. `lastChangeMade` fires when `changeRounds >= 2`, goes to WaitSendDate with no third review, and the manager is told when `approved` is false |
| q2 | Yes. The `at: sendAt` timer on ReviewWelcomeEmail gives `sendDateReached` (the passing smoke path goes this way) |
| q3 | Yes. `escalationLapsed` goes to TellEscalationLapsed, and a decision already given is read first |
| q4 | Yes. AnswerSurvey has no timer |
| q5 | Yes. `weekEndAt` is the fifth working day |
| q6 | Yes. The `publicHolidays` parameter is read by SetDeadline, SetDates and PlanNextTry |
| q7 | Mostly. One notice to the four, and the new hire is told only after cancelledByHead. But the text adds "People Ops will contact you" (a C3 point) |

The library overrides none of the answers.

## Findings

See `evaluation.json`. There is no LOG.md and the session wrote no `FRICTION:` lines. These are the most important:

1. **(high) The paths were generated wrong, not the library.** 14 of the 17 smoke paths fail. All paths share one parameter set, the answers come from the wrong rule case, two forms of one state are answered at once, the watch forms get no answers, a counter-guarded route can't happen, and Preparation has no routes. Fix in `alternatives/C-roles/tools/static.mjs`.
2. **(high) One generic child and a flat chart.** The three teams are one child process with a `part` switch, and no pre-start composite exists, so the withdrawal form is copied into 8 states. Fix in the skill's SKILL.md and in `alternatives/C-roles/processes/Roles/prompts/Design.md`.
3. **(medium) The skill's check.sh stops on timer-only leaves.** Its layers fail on false positives for leaves whose only event the timer sends (`when: "false"`), so the unchanged check runs no path. Fix in the skill's `scripts/cases.mjs`.

## Top three changes to alternative C

1. **`alternatives/C-roles/tools/static.mjs`:** generate the parameters for each route from the rule case of its first data decision, and the form answers from the rule case of the event taken at each state. Address child forms by state or instance, and answer one form per state visit. Skip routes whose guards need a counter, or unroll them. Emit the child process's routes (Preparation's otherModelPicked, waitChosen, startDateMoved). Add children and files checks to each path. This alone would have turned most of the 14 failures into passes and covered the expected paths that were never run.
2. **`alternatives/C-roles/tools/role-agent.mjs`** (the Reviewer's allowed tools) **and `processes/Roles/prompts/Review.md`:** let the Reviewer write and run hand paths under `paths/` for the branches no smoke path reaches. RESULT.md:85: "The Reviewer tried to run hand paths, but the permission mode denied it". Make a branch that has neither a passing smoke path nor a hand path a hard finding, not an "accepted, minor" one.
3. **`alternatives/C-roles/processes/Roles/prompts/Design.md`:** require one child process per kind of parallel work (spawned with `ctx.spawn` from a handler where a table can name only one process) and a composite for "at any point before X" cancellations. Also, where the source has a role write a text from facts the run already holds, require an agent draft with a stand-in. `check-c.sh` could flag a spawn whose child starts by switching on a parameter.
