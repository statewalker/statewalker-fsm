# Evaluation: C3 / s8-onboarding (alternative C export)

Rerun with a frozen copy of the skill's scripts (`/tmp/claude-0/s/123476035823/scratchpad/eval/C3/s8-onboarding/scripts`) on two fresh copies (`…/a`, `…/b`) of the work folder, plus a third copy (`…/x`) holding 7 paths the evaluator wrote. Nothing was changed in the repository apart from these two files.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate processes` and `--strict` both print `valid: ArrivalWork, FacilitiesWork, ITWork, Onboarding, PayrollWork` with no warning. Build succeeds (`logs/check/build.txt`). |
| C2 | 1 | `check.sh a` (default) ends with `LAYERS FAILED: a route or rule finding above … the paths did not run` (13 RULE lines, the same as the session's `logs/check/static.txt`). With `CHECK_LAYERS=0` all 10 kept paths PASS, on a and on b. But they cover only 2 of the 10 minimum paths: happy (`smoke-Onboarding-completed-4`/`-7`, rating 4) and out of stock then wait once (in **every** path, ITWork goes `outOfStock → waitChosen → … → laptopReady`). No path runs missing field, other model, two rounds, escalation new date, escalation cancel, withdrawal during the parallel work, low rating or no buddy. `static.txt` shows routes and rule cases for 6 of these: `CheckRequest:returned`, `PrepareArrival:headCancelled`, `PrepareArrival:offerWithdrawn`, `ReviseWelcomeEmail:roundsUsed`, `RateSurvey:lowRating → HoldFollowUp`, `BuddyNamed:notNamed`. ITWork's and ArrivalWork's routes are not printed, so other model and moved date have only a rule case (`ChooseLaptop:otherModelPicked`, `DecideEscalation:dateMoved`). The layer run itself fails, and 14 of the 24 paths generated from those routes did not reproduce (RESULT.md). So the layers cannot count as a passing proof: 1. |
| C3 | 2 | MAPPING.md maps every sentence: request + CheckRequest loop, three teams, IT out-of-stock choice/wait, Payroll contract request, deadline + Head of People, welcome email write/review/2 rounds, send day, buddy, survey, follow-up, withdrawal. One thing is invented: `MeetNewHire:buddyUnavailable → AssignBuddy` (MAPPING "assumed"; the source has no buddy refusal). The declined request → `cancelled` and the `childFailed` engine end are allowed. |
| C4 | 2 | People are asks. Data decisions are table rules (CheckRequest, BuddyNamed, RateSurvey, ContractAttached). Waits are `at` timers with `rehearsalDayMs`. Three different team processes (ITWork, FacilitiesWork, PayrollWork), but through a router child `ArrivalWork` spawned 5× (`forEach ["it","facilities","payroll","deadline","offer"]`, Onboarding/process.fsm.json PrepareArrival). This works around the one-process table spawn, but the deadline and offer watches also become children, and results come back through shared files (`work/desk-facilities.json`, `watch/deadline.json`) rather than child outputs. Composites Requesting/Welcoming/FirstWeek each have a description, an outcome and `outputs`. **No agent state**: the welcome email (expected as a natural agent state) is a People Ops form (MAPPING.md:107), so there is no tier/effort to judge and no "Where this state sits" prompt to quote. Withdrawal is six per-state forms rather than one composite transition. |
| C5 | 2 | Leaf descriptions are imperatives, and outcomes are checkable ("sendOn is emailLeadDays working days before startDate…"). Some process-level descriptions are noun phrases: ArrivalWork "One line of the arrival's preparation…", ITWork "IT's part of the preparation…". DeadlineWatch's outcome "while it goes on, watch/deadline.json holds…" is not one fact. Goals in MAPPING tie each composite outcome to its leaves. |
| C6 | 3 | No code files, only table rules. Spawn keys are fixed (`key: item`). The unbounded loops all contain a person (request, IT choice, escalation, buddy). The `state.enteredAt` reads are fixed per visit. The SET FAILS cases are values that the schema or an upstream check rule out (see finding 1). |
| C7 | 3 | a and b: same PASS lines (`diff` of outputs: same). Per path, the traces' end, steps, visits, children (`ArrivalWork 5, ITWork 1, FacilitiesWork 1, PayrollWork 1`), files and instances are identical once UUIDs and timestamps are stripped. |
| C8 | 2 | `logs/metrics.json`: 7 calls, 0 rework, wall 2397 s less 36 s expert = 2361 s machine, $6.26. From the Designer's transcript: 3 `check-c.sh` runs (≤ 3 validate attempts). But the Designer spent most of its late Bash calls on 14 generated paths that did not reproduce, then dropped them as "contested": a dead end. |
| C9 | n/a | No agent states. |

## Expectations

- Forms: all present (request, review, laptopChoice, escalation, survey, contract request `ProvideContract`, follow-up `conversation`). ✓
- Parallel: three different team processes, joined on all three `confirmed` (`allConfirmed`). Partly ✓ (through the ArrivalWork router).
- Loops: request completion ✓ (evaluator path `e-missing` PASS), review bounded to 2 rounds then sent with a manager notice ✓ (`e-tworounds` PASS, `outbox/manager-notice.md` "sent as it stands"), IT wait retry ✓ (kept paths).
- Agent work: ✗ (the welcome email is a form).
- Deadlines: `at` timers from parameters, shortened by `rehearsalDayMs` ✓. Escalation cancel ✓ (`e-esccancel` PASS: `deadlinePassed → cancelled`, stop notices to all three teams). Moved date is not runnable by a scripted path (see the scenario finding).
- Buddy assigned when none named ✓ (`e-nobuddy`). Low rating → follow-up ✓ (`e-low`). Withdrawal during the parallel work ✓ (`e-withdraw`: `PrepareArrival:offerWithdrawn`). Other model ✓ (`e-othermodel`: ITWork `outOfStock otherModelPicked laptopReady confirmed`).
- All of these pass only on the evaluator's paths. The session kept none of them.

## Path checks

- `AMBIGUOUS smoke-Onboarding-completed-7: its checks also pass on smoke-Onboarding-completed-6`. completed-4 and completed-7 have the same route spec.
- `files` checks are existence only (`"outbox/cancellation.md": ""`). No path pins a child step, so the out-of-stock loop that every path takes is never checked.

## Expert answers

q1–q8 are all honoured (RESULT.md "Owner answers"; q1 checked by `e-tworounds`, q4 by `e-esccancel`'s stop notices, q8 by the `declined` route). q2's "send when written, without review" is done through ReviewWelcomeEmail's overdue timer: the review form opens and closes at once. That is a quirk, not an override.

## Top changes to alternative C

1. `alternatives/C-roles/tools/static.mjs` (answersFor/childAnswers/kids): give answers per child instance and route, not the child's first covering route repeated. Answer only the form whose rule gives the step's event (not every form in `ex.forms`, which answers the withdrawal form too early). Carry the branch case's field (rating, buddy) into the form that sets it. This alone would have kept most of the 14 dropped paths.
2. `alternatives/C-roles/prompts/Review.md` and `tools/check-c.sh`: a covering route with no reproducing path is a hard finding (send back to Design). It must not be accepted as "contested".
3. `alternatives/C-roles/processes/Roles/prompts/Analyse.md` / `Design.md`: name agent candidates (texts built from data, such as the welcome email) and model "cancel at any time before X" as one composite transition.

## Findings

See `evaluation.json` (engine: cases.mjs false positives; skill/alt-C: the path generator; the missing agent state; withdrawal shape; weak path checks; scenario: the moved-date path cannot be scripted). There is no LOG.md, so there are no FRICTION lines to quote.
