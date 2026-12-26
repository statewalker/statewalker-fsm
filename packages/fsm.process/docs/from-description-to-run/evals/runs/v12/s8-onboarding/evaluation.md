# Evaluation: s8-onboarding, v12 (Formalize export)

The evaluator reran this in `/tmp/claude-0/s/095379950585/scratchpad/fzi/v12/s8-onboarding/eval/s8-onboarding/`. The copies there are:

- `scripts/`: a frozen copy of the scripts;
- `a` and `b`: work copies;
- `c`: a static copy;
- `d` and `e`: hand-path copies, each with 11 of the evaluator's `paths/hand-*.json`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate` gives `valid: NewHireOnboarding, PreparationTask` with no warnings; `build` is ok. |
| C2 | 0 | The export has no `paths/`. `check.sh a`/`b` give LAYERS FAILED (38 ROUTE MODEL findings, plus RULE DECLINE/GAP/SET FAILS on absent laptopChoice, newHireName and laptopModel). `--static --paths c` gives 18 errors and 5 generated paths. All 5 pass but all end `cancelled` at the request (`CheckRequest: the simulated data takes incomplete`): ends 1/3, branches 7/47. The completed end is never run by Formalize's own paths. |
| C3 | 2 | The source is mapped: request fields with a send-back for missing ones; three parallel team tasks; out of stock with another model or wait; the contract asked from People Ops; escalation to the Head of People, who moves the date or cancels; the welcome email with at most two rounds; a buddy, or one assigned; the day-one meeting; the end-of-week survey with a follow-up below the threshold; withdrawal before day one cancels. The `notCompleted` end is the expert's answer (states:decline-after:AnswerSurvey), not an invention. One point is lost: the source's deadline ("if a team has not confirmed five working days before the start date, People Ops escalates") becomes something People Ops must report by hand. |
| C4 | 1 | The hierarchy is good: Request, Preparation, Welcome and FirstWeek [DayOneWithBuddy, EndOfWeekSurvey], with the teams spawned as children (forEach `["laptop","badge","contract"]`, skipIf confirmed, respawned after a moved date). But every wait is a form, not a timer: AwaitNextWorkingDay, AwaitSendDay, AwaitDayOne, AwaitEndOfWeek, and the escalation deadline. The working-day parameters are read only by messages. The three teams are one generic PreparationTask with a RoutePreparationTask router. There are no agent states, so tiers do not apply. |
| C5 | 2 | Names and descriptions are clear, but the MAPPING lint flags `CheckRating.ratingLow` ("at or below" as two facts joined by "or"), and 38 ROUTE MODEL findings remain. |
| C6 | 2 | No code. The rounds and children are bounded. The static run finds SET FAILS and GAP on absent request fields, and RULE NO CASE on AwaitNextWorkingDay. |
| C7 | 3 | `a`/`b` give identical output. The 11 hand paths give the same results on `d` and on `e` (same visits, 3 PreparationTask children each). |
| C8 | 1 | Formalize ended `checkFailed`: Report failed 3 times on "summary.txt does not hold the lint's MAPPING.md: ok". Validate ran 4 rounds, with 9 rework agent calls (Slice sendBack ×2 on NO CASE AwaitNextWorkingDay, chartFault ×2, WritePhase revisions, Report ×3). Wall time 1799 s, of which the expert waited 56 s, so machine time is 1743 s. The run cost $12.06 for 35 agent calls and 2 question rounds (12 + 1 questions). |
| C9 | n/a | No agent states. |

**Total: 14/24.**

## Path checks

On both `d` and `e` with CHECK_LAYERS=0, these hand paths PASS:

- happy
- missing-field
- stock-other
- stock-wait
- email-two-rounds
- escalate-cancel
- withdraw-parallel
- low-rating
- no-buddy

One is REFUSED: escalate-move, with "surface deleted: an answer breaks the form's schema". The scripted player answered a form of the old child (root.1) that the escalation had killed. After the move, the children root.4 to root.6 were respawned with the new date, so the chart does the move right; the refusal is the player's limit (engine finding).

The AMBIGUOUS lines all concern the evaluator's paths, where one answer could fit two open forms at once (for example withdraw-parallel, or the team tasks in happy). They are a property of the parallel forms and do not change any verdict.

Formalize's own five generated paths all end in cancelled. Proving only the request refusal is not enough.

## Expert answers

13 answers came in over two rounds, and they are honoured:

- People Ops records a withdrawal;
- the contract may be given at the start, otherwise People Ops supplies it on request;
- People Ops fills in the welcome details and the address;
- IT creates the accounts by hand;
- the email is written as a file that People Ops sends;
- the second round is sent without review, and the manager is told;
- a late review sends the email on the day as it stands;
- a declined team task escalates at once;
- `notCompleted` is used for late declines and the follow-up;
- the buddy is assigned before day one.

The only partial one is `states:late:AwaitSendDay`, which is honoured in routing. But "that day" is a form that People Ops answers, not a date the run keeps.

## Findings

See `evaluation.json`. The biggest loss: every wait and deadline is a form instead of a timer (C4, part of C3), and the Report stage then looped on a lint finding it could not fix, so Formalize ended checkFailed (C8).
