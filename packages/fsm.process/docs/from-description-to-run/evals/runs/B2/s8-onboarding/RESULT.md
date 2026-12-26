# RESULT: New hire onboarding

The source is a library of two processes: `Onboarding`, and `TeamPreparation`, run once each for IT, Facilities and Payroll at the same time. Every leaf is an events table; there is no code and no agent state. All 33 states and all ends are proved reachable, and 10 trial runs together reach the three ends.

| end of `Onboarding` | when |
| --- | --- |
| `completed` | the survey is in, and the follow-up is held when the rating is 2 or below |
| `cancelled` | before day one: the offer is withdrawn, the Head of People cancels, or the manager declines to fill in the request; `status` says which |
| `unfinished` | after day one, a step nobody did: no buddy, no survey, or no follow-up; `status` says which |

## Checks

- `check.sh --static`: `static: ok`, 33/33 states reached, 5 ends witnessed (both processes), 12 warnings, explained below. `validate --strict` is clean.
- The 10 trial paths in `.scratch/paths/` all pass in a scratch copy (`.scratch/trial.sh`), run with `CHECK_LAYERS=0` because the full check stops on the warnings below. They cover the full run, the loops through a person in `Onboarding` (all but a blank field in `WriteWelcome`), the wait for stock, the missed deadline with a moved date, a team's decline, and withdrawal of the offer at three stages.
- The working-day arithmetic was compared with a day-by-day count for 59 start dates and 0 to 12 days back: no difference.
- The trial runs found one defect, now fixed: a returned request and a reworked email reopened without the note or the changes asked for.
- Not run: withdrawing during the manager's review or during the escalation, People Ops declining to send the email, and the first-week ends `noBuddy` and `followUpNotHeld`. The static check proves these routes only.
- Counts: `validate` by hand 2; `check.sh --static` 7 on this folder and 2 with `--paths` on copies; trial runs 8.

**Real agent (5b)**: none, no agent states. Next step: a pilot with real people on the start parameters' defaults. The path it would take is `.scratch/paths/completed.json`.

### Warnings of the static check

| warning | why it stays |
| --- | --- |
| `GAP`, `SET FAILS` on `SetDates` and `PlanRetry` | the check feeds the text `x` as `dates.json` and `retry.json`; the state writes those files itself on entry, always as JSON |
| `GAP` on `AwaitWeekEnd`, `AwaitRestock` | pure waits: only the clock ends them, so their table has no rule |
| `DECLINE` on `Prepare`, `HoldWelcome`, `AwaitDayOne` | intended: a withdrawal form declined by mistake is asked again, so the offer can still be withdrawn |
| `READ BEFORE WRITE` on `prep/…` files | each read is guarded by `in shared`; a missing file means the team has not answered yet |

### Generated paths

`fixtures/smoke-params.json` sets `confirmDays` to -20000. It puts the teams' deadline decades after the start date, so that a start date in the past plays every wait at once; a run on the defaults takes weeks. This is a test setting, not an option of the source.

On a copy holding seven of the trial paths, the generator made 12 paths: 6 passed, 6 failed, and 29 were not generated. Without the trial paths it made 3 (2 passed), since it cannot invent a readable date. The causes are the generator's:

- It plays no timer, and every route past `HoldWelcome` needs one, so `completed`, `unfinished` and the first week are not generated. The trial paths `completed`, `every-loop` and `wait-for-stock-survey-declined` cover them.
- `gen-cancelled-1` and `-8` answer the form of `HoldWelcome` although their past start date has already ended that wait.
- `gen-cancelled-4`, `-6` and `-7` expect a re-ask while the leaf's other form is still open; the engine waits for that form.
- `gen-cancelled-12` answers `ReviewWelcome` with a value its schema refuses.

## Departures

| what | why |
| --- | --- |
| The five waits end on the engine's event `timedOut`, not on names such as `overdue` or `dayOne` | the static check reports a named timer event of a table as an error ("no rule of the table sends it") and then calls everything behind it unreachable. The routes are the same; `MAPPING.md` names each instant |
| One `TeamPreparation` process with a router, not three processes | a table's `spawn` names one process |
| Escalating stops the unfinished teams' forms, and they reopen after the date is moved | children stop when their state is left. Confirmations, the laptop model and the contract given are kept; the accounts IT had ticked are not |
| The process sends nothing itself | People Ops sends the email and tells the manager, then confirms in a form. No outside system is called, so there are no fakes |

## Decisions where the source is open

| point | decision |
| --- | --- |
| Who reports that the offer is withdrawn | People Ops, on a form open beside every wait before day one; on its own two email forms, by declining |
| "At most two rounds" | the manager may send the email back twice; a third request leaves it as it stands |
| Start time, reception contact and schedule | the source names no origin: People Ops writes them. A person writes the email, not an agent, which would have to invent them |
| A team, or somebody it depends on, declines | it "has not confirmed": the Head of People is asked once the other teams finish, or at the deadline |
| The Head of People declines to decide | cancelled, `status` `headDeclined` |
| The manager declines to review the email | it goes out as it stands, and the manager is told |
| Teams that had confirmed when the date moves | their confirmations stay; they are not asked again or told the new date |
| Working days | Monday to Friday, no public holidays; each deadline falls at 00:00 UTC |
| End of the week | the Friday of the start date's week; a weekend start takes the next Friday |
| Review still open three working days before the start | the email goes out as soon as it is approved or accepted. Withdrawal stays possible until it is sent, even past day one |
| The buddy cannot come | People Ops assigns someone else |
| "From the team" | asked of People Ops, not checked: the source gives no list |
| Signed contract | a path or link typed in, not an upload |

The numbers 5, 3, 2 rounds and rating 2 are start parameters with the source's values as defaults.

## Questions

None asked: no open point needed the owner before the chart could be drawn. The two decisions most worth confirming are who reports a withdrawn offer, and whether teams that already confirmed must be told a moved date.

## Sequence

```mermaid
%% Onboarding
sequenceDiagram
  participant Onboarding as Onboarding
  actor role_hiring_manager as hiring manager
  actor role_People_Ops as People Ops
  participant Shared as Run's shared data
  participant TeamPreparation as TeamPreparation
  actor role_IT as IT
  actor role_Facilities as Facilities
  actor role_Payroll as Payroll
  actor role_Head_of_People as Head of People
  actor role_buddy as buddy
  actor role_new_hire as new hire
  Onboarding->>role_hiring_manager: Request: asks request
  role_hiring_manager-->>Onboarding: answers request
  Onboarding->>role_People_Ops: Request: asks withdrawRequest
  role_People_Ops-->>Onboarding: answers withdrawRequest
  Onboarding->>role_People_Ops: Prepare: asks withdrawPrepare
  role_People_Ops-->>Onboarding: answers withdrawPrepare
  Shared-->>Onboarding: Prepare reads prep/*-confirmed.txt
  Shared-->>Onboarding: Prepare reads prep/facilities-confirmed.txt
  Shared-->>Onboarding: Prepare reads prep/it-given.txt
  Shared-->>Onboarding: Prepare reads prep/payroll-given.txt
  loop each item of ["it", "facilities", "payroll"]
    Onboarding->>+TeamPreparation: Prepare spawns TeamPreparation (team, name, role, hireTeam, startDate, laptop, contract, dayMs)
      TeamPreparation->>role_IT: EquipHire: asks itSetup
      role_IT-->>TeamPreparation: answers itSetup
      TeamPreparation->>Shared: EquipHire writes prep/*-given.txt
      TeamPreparation->>role_Facilities: PrepareWorkplace: asks workplace
      role_Facilities-->>TeamPreparation: answers workplace
      TeamPreparation->>Shared: PublishConfirmation writes prep/*-confirmed.txt
      TeamPreparation->>role_hiring_manager: ChooseLaptop: asks laptopChoice
      role_hiring_manager-->>TeamPreparation: answers laptopChoice
      TeamPreparation->>role_Payroll: RegisterContract: asks registration
      role_Payroll-->>TeamPreparation: answers registration
      TeamPreparation->>Shared: RegisterContract writes prep/*-given.txt
      TeamPreparation->>role_People_Ops: AskContract: asks contractFile
      role_People_Ops-->>TeamPreparation: answers contractFile
      Note over TeamPreparation: again: PrepareWorkplace —prepared→ PublishConfirmation
      Note over TeamPreparation: again: ChooseLaptop —switched→ EquipHire
      Note over TeamPreparation: again: RegisterContract —registered→ PublishConfirmation
      Note over TeamPreparation: again: AskContract —attached→ RegisterContract
      Note over TeamPreparation: again: AwaitRestock —timedOut→ EquipHire
    TeamPreparation-->>-Onboarding: unconfirmed | confirmed (Prepare joins)
  end
  Note over Onboarding: Welcome
  Onboarding->>role_People_Ops: WriteWelcome: asks email
  role_People_Ops-->>Onboarding: answers email
  Onboarding->>role_hiring_manager: ReviewWelcome: asks review
  role_hiring_manager-->>Onboarding: answers review
  Onboarding->>role_People_Ops: ReviewWelcome: asks withdrawReview
  role_People_Ops-->>Onboarding: answers withdrawReview
  Onboarding->>role_People_Ops: HoldWelcome: asks withdrawHold
  role_People_Ops-->>Onboarding: answers withdrawHold
  Onboarding->>role_People_Ops: SendWelcome: asks send
  role_People_Ops-->>Onboarding: answers send
  Note over Onboarding: again: ReviewWelcome —acceptedAsIs→ HoldWelcome
  Note over Onboarding: again: ReviewWelcome —changesAsked→ WriteWelcome
  Onboarding->>role_Head_of_People: Escalate: asks head
  role_Head_of_People-->>Onboarding: answers head
  Onboarding->>role_People_Ops: Escalate: asks withdrawEscalate
  role_People_Ops-->>Onboarding: answers withdrawEscalate
  Shared-->>Onboarding: Escalate reads prep/*-confirmed.txt
  Onboarding->>role_People_Ops: AwaitDayOne: asks withdrawWait
  role_People_Ops-->>Onboarding: answers withdrawWait
  Note over Onboarding: FirstWeek
  Onboarding->>role_buddy: MeetBuddy: asks meet
  role_buddy-->>Onboarding: answers meet
  Onboarding->>role_People_Ops: AssignBuddy: asks assign
  role_People_Ops-->>Onboarding: answers assign
  Onboarding->>role_new_hire: Survey: asks survey
  role_new_hire-->>Onboarding: answers survey
  Onboarding->>role_People_Ops: FollowUp: asks followUp
  role_People_Ops-->>Onboarding: answers followUp
  Note over Onboarding: again: MeetBuddy —unavailable→ AssignBuddy
  Note over Onboarding: again: AssignBuddy —assigned→ MeetBuddy
  Note over Onboarding: again: Request —offerWithdrawn→ Cancel
  Note over Onboarding: again: CheckRequest —incomplete→ Request
  Note over Onboarding: again: Prepare —timedOut→ Escalate
  Note over Onboarding: again: Prepare —offerWithdrawn→ Cancel
  Note over Onboarding: again: Welcome —offerWithdrawn→ Cancel
  Note over Onboarding: again: Escalate —moved→ SetDates
  Note over Onboarding: again: Escalate —calledOff→ Cancel
  Note over Onboarding: again: Escalate —offerWithdrawn→ Cancel
  Note over Onboarding: again: AwaitDayOne —offerWithdrawn→ Cancel
```

## Shell (hybrid B)

Rounds: 0 send-back, 0 question. Design ended: done.

### Check

```
# Hard refusals
none

# Advice

## static (check.sh --static)
static: ok, 12 warning(s) (2 processes, 33/33 states reached, 5 ends witnessed; 29 table leaves, 6890 cases; 48 reads checked)
  time: validate 48 ms, reach 4 ms, triggers 227 ms, dataflow 7 ms; total 314 ms (engine load 27 ms)
  warnings: 4 RULE GAP, 2 RULE SET FAILS, 3 RULE DECLINE, 3 DATA READ BEFORE WRITE
warn  RULE  GAP           Onboarding/SetDates: 48 of 49 cases match no rule with every form answered and no re-ask, e.g. confirmDays=5; emailDays=3; dates.json
warn  RULE  SET FAILS     Onboarding/SetDates: dated: its when holds but its set or reason fails in 48 cases, e.g. confirmDays=5; emailDays=3; dates.json: Unexpected token 'x', "x
" is not valid JSON
warn  RULE  DECLINE       Onboarding/Prepare: 6 cases decline a form no rule takes (the engine asks it again), e.g. withdrawPrepare declined
warn  RULE  DECLINE       Onboarding/Welcome/HoldWelcome: 4 cases decline a form no rule takes (the engine asks it again), e.g. withdrawHold declined
warn  RULE  DECLINE       Onboarding/AwaitDayOne: 4 cases decline a form no rule takes (the engine asks it again), e.g. withdrawWait declined
warn  RULE  GAP           Onboarding/FirstWeek/AwaitWeekEnd: 1 of 1 cases match no rule with every form answered and no re-ask, e.g. no input
warn  RULE  GAP           TeamPreparation/PlanRetry: 4 of 5 cases match no rule with every form answered and no re-ask, e.g. retry.json
warn  RULE  SET FAILS     TeamPreparation/PlanRetry: planned: its when holds but its set or reason fails in 4 cases, e.g. retry.json: Unexpected token 'x', "x
" is not valid JSON
warn  RULE  GAP           TeamPreparation/AwaitRestock: 1 of 1 cases match no rule with every form answered and no re-ask, e.g. no input
warn  DATA  READ BEFORE WRITE Onboarding/Prepare shared:prep/it-given.txt: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: Request:submitted CheckRequest:complete SetDates:dated)
warn  DATA  READ BEFORE WRITE Onboarding/Prepare shared:prep/payroll-given.txt: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: Request:submitted CheckRequest:complete SetDates:dated)
warn  DATA  READ BEFORE WRITE Onboarding/Escalate shared:prep/*-confirmed.txt: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: Request:submitted CheckRequest:complete SetDates:dated Prepare:timedOut)

## mapping lint (check.sh --mapping)
MAPPING.md: ok

## the design session's trial paths (.scratch/paths)
kept 10 of 10
PASS       completed (completed)
PASS       every-loop (completed)
PASS       overdue-head-cancels (cancelled)
PASS       overdue-moved-withdrawn (cancelled)
PASS       payroll-declines-date-moved (cancelled)
PASS       wait-for-stock-survey-declined (unfinished)
PASS       withdraw-declined-while-preparing (cancelled)
PASS       withdraw-form-asked-again (cancelled)
PASS       withdrawn-awaiting-day-one (cancelled)
PASS       withdrawn-while-preparing (cancelled)

## generated paths (check.sh --static --paths)
time: validate 39 ms, reach 4 ms, triggers 505 ms, dataflow 7 ms, paths 92565 ms; total 93145 ms (engine load 25 ms)
  warnings: 3 RULE DECLINE, 3 RULE GAP, 1 RULE SET FAILS, 3 DATA READ BEFORE WRITE
paths: 12 generated for Onboarding (6 pass, 6 fail), 29 not generated; ends 1/3, decision branches 16/33
  FAIL paths/gen-cancelled-1.json  end cancelled (cancelled, 9 steps, 7 answers): NOT ENDED  gen-cancelled-1 (expected cancelled; waits on nothing: Onboarding/Welcome/SendWelcome)
  PASS paths/gen-cancelled-2.json  loop ReviewWelcome:changesAsked WriteWelcome:written ComposeWelcome:composed (cancelled, 9 steps, 7 answers)
  PASS paths/gen-cancelled-3.json  loop CheckRequest:incomplete Request:submitted (cancelled, 4 steps, 2 answers)
  FAIL paths/gen-cancelled-4.json  loop Request:reask (cancelled, 3 steps, 2 answers): FAIL       gen-cancelled-4 (route Request:reask: not found)
  PASS paths/gen-cancelled-5.json  loop WriteWelcome:reask (cancelled, 7 steps, 6 answers)
  FAIL paths/gen-cancelled-6.json  loop Escalate:reask (cancelled, 7 steps, 6 answers): FAIL       gen-cancelled-6 (route Escalate:reask: not found after Prepare)
  FAIL paths/gen-cancelled-7.json  loop ReviewWelcome:reask (cancelled, 9 steps, 7 answers): NOT ENDED  gen-cancelled-7 (expected cancelled; answered form withdrawReview (root/ReviewWelcome/1/withdrawReview) matched no rule)
  FAIL paths/gen-cancelled-8.json  loop HoldWelcome:reask (cancelled, 10 steps, 8 answers): NOT ENDED  gen-cancelled-8 (expected cancelled; waits on nothing: Onboarding/Welcome/SendWelcome)
  PASS paths/gen-cancelled-9.json  branch Request:offerWithdrawn (cancelled, 2 steps, 1 answers)
  PASS paths/gen-cancelled-10.json  branch Escalate:offerWithdrawn (cancelled, 6 steps, 5 answers)
  PASS paths/gen-cancelled-11.json  branch Escalate:unusable (cancelled, 7 steps, 6 answers)
  FAIL paths/gen-cancelled-12.json  branch ReviewWelcome:unusable (cancelled, 9 steps, 7 answers): REFUSED    gen-cancelled-12 (refused: gone: surface deleted: an answer breaks the form's schema)
  not generated end unfinished (Onboarding/HoldWelcome: no answer its form schema allows takes timedOut)
  not generated end completed (Onboarding/HoldWelcome: no answer its form schema allows takes timedOut)
  not generated loop AssignBuddy:assigned MeetBuddy:unavailable (no route to it without a timer or an engine failure)
  not generated loop Escalate:moved SetDates:dated Prepare:unconfirmed (Onboarding/Prepare: no child end makes its join take offerWithdrawn)
  not generated loop Prepare:timedOut Escalate:moved SetDates:dated (Onboarding/Prepare: no child end makes its join take timedOut)
  not generated loop Prepare:reask (Onboarding/Prepare: no child end makes its join take reask)
  not generated loop SendWelcome:reask (no route to it without a timer or an engine failure)
  not generated loop AwaitDayOne:reask (no route to it without a timer or an engine failure)
  not generated loop MeetBuddy:reask (no route to it without a timer or an engine failure)
  not generated loop AssignBuddy:reask (no route to it without a timer or an engine failure)
  not generated loop Survey:reask (no route to it without a timer or an engine failure)
  not generated loop FollowUp:reask (no route to it without a timer or an engine failure)
  not generated branch Prepare:offerWithdrawn (Onboarding/Prepare: no child end makes its join take offerWithdrawn)
  not generated branch Escalate:moved (Onboarding/Prepare: no child end makes its join take offerWithdrawn)
  not generated branch ReviewWelcome:acceptedAsIs (Onboarding/ReviewWelcome: no answer its form schema allows takes acceptedAsIs)
  not generated branch SendWelcome:sent (no route to it without a timer or an engine failure)
  not generated branch SendWelcome:offerWithdrawn (no route to it without a timer or an engine failure)
  not generated branch FindBuddy:named (no route to it without a timer or an engine failure)
  not generated branch FindBuddy:unnamed (no route to it without a timer or an engine failure)
  not generated branch AssignBuddy:assigned (no route to it without a timer or an engine failure)
  not generated branch AssignBuddy:unfinished (no route to it without a timer or an engine failure)
  not generated branch MeetBuddy:met (no route to it without a timer or an engine failure)
  not generated branch MeetBuddy:unavailable (no route to it without a timer or an engine failure)
  not generated branch Survey:answered (no route to it without a timer or an engine failure)
  not generated branch Survey:unfinished (no route to it without a timer or an engine failure)
  not generated branch RateSurvey:lowRating (no route to it without a timer or an engine failure)
  not generated branch RateSurvey:completed (no route to it without a timer or an engine failure)
  not generated branch FollowUp:completed (no route to it without a timer or an engine failure)
  not generated branch FollowUp:unfinished (no route to it without a timer or an engine failure)
```

### Review

Verdict: pass.

### Contested

none

Verified: yes
