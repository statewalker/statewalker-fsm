# RESULT

Verified with stand-ins, no real agent tried: 2 process(es) compiled by the Formalize3 compiler from `model.json` (2630 lines) into 43 files (12947 lines). 34 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Onboarding, Prepare
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Onboarding 62 pairs, 24 covering routes; Prepare 23 pairs, 11 covering routes; 8 ms)
cases: ok (32 table leaves, 9190 cases, 32 from cases.json; 513 ms)
  paths-needed: 30 crossings, 30 covered, 0 no path checks; keep 1 of 33 paths: prepare-supply-contract-not-confirmed-elsewhere
  branches: 9 decision branches, 9 taken by a path
PASS       assign-buddy-assigned (completed)
PASS       assign-buddy-cancelled (cancelled)
PASS       cancelled (cancelled)
PASS       change-rounds-bound (completed)
PASS       change-rounds-twice (cancelled)
PASS       check-rating-rated-low (completed)
PASS       complete-request-cancelled-asked-again (cancelled)
PASS       complete-request-cancelled (cancelled)
PASS       complete-request-resubmitted-once (completed)
PASS       completed (completed)
PASS       escalate-cancelled-2 (cancelled)
PASS       escalate-cancelled (cancelled)
PASS       escalate-moved (completed)
PASS       fill-request-cancelled-asked-again (cancelled)
PASS       fill-request-cancelled (cancelled)
PASS       follow-up-cancelled (cancelled)
PASS       meet-new-hire-buddy-refused (completed)
PASS       prepare-pick-laptop-not-confirmed-elsewhere (completed)
PASS       prepare-pick-laptop-switched-twice (completed)
PASS       prepare-pick-laptop-waiting (completed)
PASS       prepare-prepare-desk-not-confirmed-elsewhere (completed)
PASS       prepare-register-contract-not-confirmed-elsewhere (completed)
PASS       prepare-supply-contract-contract-supplied-twice (completed)
PASS       prepare-supply-contract-not-confirmed-elsewhere (completed)
PASS       prepare-teams-cancelled (cancelled)
PASS       remind-new-hire-not-reminded (completed)
PASS       remind-new-hire-reminded (completed)
PASS       return-request-cancelled (cancelled)
PASS       review-email-cancelled (cancelled)
PASS       send-email-cancelled (cancelled)
PASS       wait-to-send-cancelled-asked-again (cancelled)
PASS       wait-to-send-cancelled (cancelled)
PASS       write-email-cancelled (cancelled)
AMBIGUOUS  cancelled: its checks also pass on fill-request-cancelled-asked-again (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  completed: its checks also pass on prepare-supply-contract-contract-supplied-twice (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
  unproved  Onboarding: 15 of 62 pair(s) no path's trace takes, each on a covering route: Preparation/PrepareTeams:childFailed, RequestStage/CompleteRequest:reask, Preparation/Escalate:reask, WelcomeEmail/ReviewEmail:reviewOverdue, WelcomeEmail/ReviewEmail:reask, TellReviewOverdue:overdueTold, SendEmail:reask, WaitDayOne:cancelled, WaitDayOne:reask, BuddyStage/MeetNewHire:reask, BuddyStage/AssignBuddy:reask, SurveyStage/Survey:surveyOverdue …
  unproved  Prepare: 5 of 23 pair(s) no path's trace takes, each on a covering route: LaptopStage/OrderLaptop:reask, PrepareDesk:reask, ContractStage/RegisterContract:reask, LaptopStage/PickLaptop:reask, ContractStage/SupplyContract:reask
(the paths a deadline ends, the timers shortened:)
FAIL       survey-survey-overdue (route Survey:surveyOverdue: not found after WaitWeekEnd;route RemindNewHire:reminded: not found after WaitWeekEnd;visits Survey: 1, expected 2)
PASS       tell-review-overdue-overdue-told (completed)
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Onboarding/FollowUp: held → the end completed: sent as completed
EVENT   Prepare/OrderLaptop: overdue → the end notConfirmed: sent as notConfirmed
EVENT   Prepare/PickLaptop: overdue → the end notConfirmed: sent as notConfirmed
EVENT   Prepare/PrepareDesk: overdue → the end notConfirmed: sent as notConfirmed
EVENT   Prepare/RegisterContract: overdue → the end notConfirmed: sent as notConfirmed
EVENT   Prepare/SupplyContract: overdue → the end notConfirmed: sent as notConfirmed
```

## Findings

- contested `path:survey-survey-overdue`: route Survey:surveyOverdue: not found after WaitWeekEnd;route RemindNewHire:reminded: not found after WaitWeekEnd;visits Survey: 1, expected 2 (this path: `Survey`'s deadline passes: `surveyOverdue`) The writer's reason: The path scripts one `survey` answer, meant for the second visit, and nothing holds it back on the first: the survey is answered at once, so its deadline never passes (visits 1, expected 2). The owner asked that the survey stays open with People Ops reminding the new hire, so the same form must be reached again after its deadline; dropping the deadline or the return to Survey would only suit the script.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `completed` | `completed` | the shortest route to the end `completed` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `change-rounds-bound` | `completed` | loop `changeRounds` taken 2 time(s), then `roundsSpent` |
| `complete-request-resubmitted-once` | `completed` | `CompleteRequest` sends `resubmitted` back to `CheckRequest` once |
| `escalate-moved` | `completed` | `Escalate` sends `moved` back to `PlanDates` twice, the second round with the same answers |
| `tell-review-overdue-overdue-told` | `completed` | `TellReviewOverdue` sends `overdueTold` back to `WaitToSend` once |
| `assign-buddy-assigned` | `completed` | `AssignBuddy` sends `assigned` back to `MeetNewHire` once |
| `remind-new-hire-reminded` | `completed` | `RemindNewHire` sends `reminded` back to `Survey` twice, the second round with the same answers |
| `remind-new-hire-not-reminded` | `completed` | `RemindNewHire` sends `notReminded` back to `Survey` twice, the second round with the same answers |
| `fill-request-cancelled` | `cancelled` | `FillRequest` is cancelled: `cancelled` |
| `prepare-teams-cancelled` | `cancelled` | `PrepareTeams` is cancelled: `cancelled` (speculative) |
| `wait-to-send-cancelled` | `cancelled` | `WaitToSend` is cancelled: `cancelled` |
| `survey-survey-overdue` | `completed` | `Survey`'s deadline passes: `surveyOverdue` |
| `return-request-cancelled` | `cancelled` | `ReturnRequest` sends `cancelled`, declined |
| `complete-request-cancelled` | `cancelled` | `CompleteRequest` sends `cancelled`, declined |
| `escalate-cancelled` | `cancelled` | `Escalate` sends `cancelled` |
| `escalate-cancelled-2` | `cancelled` | `Escalate` sends `cancelled`, declined |
| `write-email-cancelled` | `cancelled` | `WriteEmail` sends `cancelled`, declined |
| `review-email-cancelled` | `cancelled` | `ReviewEmail` sends `cancelled`, declined |
| `send-email-cancelled` | `cancelled` | `SendEmail` sends `cancelled`, declined |
| `assign-buddy-cancelled` | `cancelled` | `AssignBuddy` sends `cancelled`, declined |
| `meet-new-hire-buddy-refused` | `completed` | `MeetNewHire` sends `buddyRefused`, declined |
| `check-rating-rated-low` | `completed` | `CheckRating` sends `ratedLow` |
| `follow-up-cancelled` | `cancelled` | `FollowUp` sends `cancelled`, declined |
| `change-rounds-twice` | `cancelled` | loop `changeRounds` taken twice, then left before its bound |
| `prepare-pick-laptop-switched-twice` | `completed` | one Prepare: `PickLaptop` sends `switched` back to `OrderLaptop` twice, on the route of `completed` |
| `prepare-supply-contract-contract-supplied-twice` | `completed` | one Prepare: `SupplyContract` sends `contractSupplied` back to `RegisterContract` twice, on the route of `completed` |
| `prepare-pick-laptop-waiting` | `completed` | one Prepare: `PickLaptop` sends `waiting`, on the route of `completed` |
| `prepare-pick-laptop-not-confirmed-elsewhere` | `completed` | one Prepare: `PickLaptop` sends `notConfirmed`, on the route of `escalate-moved` |
| `prepare-prepare-desk-not-confirmed-elsewhere` | `completed` | one Prepare: `PrepareDesk` sends `notConfirmed`, on the route of `escalate-moved` |
| `prepare-register-contract-not-confirmed-elsewhere` | `completed` | one Prepare: `RegisterContract` sends `notConfirmed`, on the route of `escalate-moved` |
| `prepare-supply-contract-not-confirmed-elsewhere` | `completed` | one Prepare: `SupplyContract` sends `notConfirmed`, on the route of `escalate-moved` |
| `wait-to-send-cancelled-asked-again` | `cancelled` | `WaitToSend` is cancelled: `cancelled`; asked again first (a needed answer left blank, a cancel declined): `WriteEmail`, `WaitToSend` (speculative) |
| `fill-request-cancelled-asked-again` | `cancelled` | `FillRequest` is cancelled: `cancelled`; asked again first (a needed answer left blank, a cancel declined): `FillRequest` (speculative) |
| `complete-request-cancelled-asked-again` | `cancelled` | `CompleteRequest` sends `cancelled`, declined; asked again first (a needed answer left blank, a cancel declined): `ReturnRequest` (speculative) |

Notes:
- no writer of newHire before it is read
- no writer of jobRole before it is read
- no writer of team before it is read
- no writer of startDate before it is read
- no writer of laptop before it is read
- no writer of buddy before it is read

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `offerWithdrawn` | Who records that the offer is withdrawn, which cancels the onboarding? | People Ops records the withdrawal, whoever first hears of it, because it owns the process and is the single place to stop the other teams' work. This is practice; the text only says "The onboarding is cancelled if the offer is withdrawn at any point before day one." | fact | Onboarding.cancel: role people-ops, before BuddyStage |
| `lateRequest` | What happens when the request is completed less than five working days before the start date? | It goes to the Head of People at once, as not confirmed in time, because the deadline has already passed and only the Head of People can move the start date or cancel. The three teams can start their work while that decision is pending. | assume | Prepare: every team form's deadline at escalateAt fires at once when it is past; PrepareTeams teamUnconfirmed -> ReportUnconfirmed -> Escalate. The teams' work during the pending decision is a departure |
| `teamRefuses` | What happens when a team, or someone it depends on, says before the deadline that it cannot do its part? | Escalate to the Head of People without waiting for the deadline, because waiting only loses time needed to move the start date or cancel. This does not apply to cases the text already handles: an out-of-stock laptop (the manager picks the other model or waits) and a missing contract file (Payroll asks People Ops for it). | assume | Prepare: a declined form ends notConfirmed, which PrepareTeams sends to ReportUnconfirmed -> Escalate; outOfStock -> PickLaptop and contractMissing -> SupplyContract stay as they were |
| `reviewPending` | What happens when the manager has not finished reviewing the welcome email three working days before the start date? | People Ops sends it as it stands and tells the manager, because the new hire needs it on time ("The welcome email goes out three working days before the start date") and the text already uses this fallback when review runs on too long. | assume | ReviewEmail deadline at sendAt: reviewOverdue -> TellReviewOverdue -> WaitToSend -> SendEmail |
| `buddyRefuses` | What happens when the buddy turns the day-one meeting down? | People Ops assigns another buddy from the team, and the onboarding carries on. This is practice: a buddy turning the meeting down is no reason to cancel, and the text already has People Ops assign a buddy when none was named. | fact | MeetNewHire: buddyRefused -> AssignBuddy |
| `surveyMissing` | What happens when the new hire does not answer the survey? | The onboarding stays open until the survey is in ("the onboarding is complete when the survey is in"), with People Ops reminding the new hire. It does not complete without the survey. Turning the survey down does not cancel the onboarding, since the person has already started: it stays open for People Ops to follow up. | assume | Survey: surveyRefused and surveyOverdue -> RemindNewHire -> Survey |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- Working days are Monday to Friday; public holidays count as working days.: The model has no holiday calendar. (source: "three working days before the start date")
- IT tries again one day after the manager chose to wait, also when that day is on a weekend.: A wait takes a fixed duration, and the model cannot read the current day to skip a weekend. (source: "waiting means IT tries again the next working day")
- While IT waits for stock, the escalation deadline is noticed when the day's wait is over, at most a day late.: A wait step has no deadline of its own; the IT form reached after it has one that fires at once. (source: "has not confirmed five working days before the start date")
- The forms of the manager, the buddy and the new hire go to the role, not to the one person; the buddy's message names them.: The model addresses roles, not named people. (source: "the buddy (named by the manager in the request)")
- People Ops turning down the form to assign a buddy or to hold the follow-up stops the run as cancelled, though after day one.: Every form needs a decline that goes to an end, and cancelled is the only end the source names besides completion. (source: "at any point before day one")
- When the request comes in less than five working days before the start date, the teams start only once the Head of People has moved the date, not while the decision is pending.: The answer lets the teams work while the Head of People decides, but the model runs only children of one spawn at the same time, not a form beside them. (source: "If any of the three teams has not confirmed five working days before the start date")
- The generated path for Survey's deadline does not reach surveyOverdue; the model keeps the loop Survey -> RemindNewHire -> Survey, and no path run has proven the surveyOverdue route.: The path scripts one `survey` answer, meant for the second visit, and nothing holds it back on the first: the survey is answered at once, so its deadline never passes (visits 1, expected 2). The owner asked that the survey stays open with People Ops reminding the new hire, so the same form must be reached again after its deadline; dropping the deadline or the return to Survey would only suit the script. (source: "the onboarding is complete when the survey is in")

## Assumptions and ambiguities

- Day one starts at 09:00 UTC, deadlines fall at that hour, and the first week ends on the Friday on or after the start date at 16:00 UTC.: The source gives days, not hours or a time zone. (source: "At the end of the week")
- The signed contract file is a path or link, given when the run starts or by People Ops when Payroll asks.: The source does not say where the file is attached, and a form takes text only. (source: "Payroll needs the signed contract file")
- People Ops sends the welcome email themselves and confirms it.: The source names no mail system. (source: "The welcome email goes out")
- After the start date moves, only the teams that had not confirmed are asked again, starting from the laptop chosen in the request.: A confirmation already given stays good for the new date. (source: "the process continues with the new date")
- People Ops is asked to remind the new hire every two days while the survey is not in.: The owner asked for reminders without saying how often. (source: "the survey is in")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 2630 lines of JSON; 2 process(es), 32 leaves (0 agent), 41 states with composites;
- library: 43 generated files, 12947 lines; 35 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Onboarding
sequenceDiagram
  participant Onboarding as Onboarding
  actor role_manager as manager
  actor role_people_ops as people-ops
  participant Shared as Run's shared data
  participant Prepare as Prepare
  actor role_it as it
  actor role_facilities as facilities
  actor role_payroll as payroll
  actor role_head_of_people as head-of-people
  actor role_buddy as buddy
  actor role_new_hire as new-hire
  Note over Onboarding: RequestStage
  Onboarding->>role_manager: FillRequest: asks fillRequest
  role_manager-->>Onboarding: answers fillRequest
  Onboarding->>role_people_ops: FillRequest: asks withdrawFillRequest
  role_people_ops-->>Onboarding: answers withdrawFillRequest
  Onboarding->>role_people_ops: ReturnRequest: asks returnRequest
  role_people_ops-->>Onboarding: answers returnRequest
  Onboarding->>role_manager: CompleteRequest: asks completeRequest
  role_manager-->>Onboarding: answers completeRequest
  Onboarding->>role_people_ops: CompleteRequest: asks withdrawCompleteRequest
  role_people_ops-->>Onboarding: answers withdrawCompleteRequest
  Note over Onboarding: again: CompleteRequest —resubmitted→ CheckRequest
  Note over Onboarding: Preparation
  Onboarding->>role_people_ops: PrepareTeams: asks withdrawPrepareTeams
  role_people_ops-->>Onboarding: answers withdrawPrepareTeams
  Shared-->>Onboarding: PrepareTeams reads prepared/*.md
  loop each item of constants.teams
    Onboarding->>+Prepare: PrepareTeams spawns Prepare (owner, newHire, jobRole, team, startDate, laptop, contractFile, escalateAt)
      Note over Prepare: LaptopStage
      Prepare->>role_it: OrderLaptop: asks orderLaptop
      role_it-->>Prepare: answers orderLaptop
      Prepare->>role_manager: PickLaptop: asks pickLaptop
      role_manager-->>Prepare: answers pickLaptop
      Note over Prepare: again: PickLaptop —switched→ OrderLaptop
      Note over Prepare: again: WaitStock —retryDue→ OrderLaptop
      Prepare->>role_facilities: PrepareDesk: asks prepareDesk
      role_facilities-->>Prepare: answers prepareDesk
      Note over Prepare: ContractStage
      Prepare->>role_payroll: RegisterContract: asks registerContract
      role_payroll-->>Prepare: answers registerContract
      Prepare->>role_people_ops: SupplyContract: asks supplyContract
      role_people_ops-->>Prepare: answers supplyContract
      Note over Prepare: again: SupplyContract —contractSupplied→ RegisterContract
      Prepare->>Shared: Publish writes prepared/*.md
      Note over Prepare: again: PrepareDesk —deskReady→ Publish
      Note over Prepare: again: ContractStage —contractRegistered→ Publish
    Prepare-->>-Onboarding: notConfirmed | confirmed (PrepareTeams joins)
  end
  Shared-->>Onboarding: ReportUnconfirmed reads prepared/*.md
  Onboarding->>role_head_of_people: Escalate: asks escalate
  role_head_of_people-->>Onboarding: answers escalate
  Onboarding->>role_people_ops: Escalate: asks withdrawEscalate
  role_people_ops-->>Onboarding: answers withdrawEscalate
  Note over Onboarding: again: Escalate —moved→ PlanDates
  Note over Onboarding: WelcomeEmail
  Onboarding->>role_people_ops: WriteEmail: asks writeEmail
  role_people_ops-->>Onboarding: answers writeEmail
  Shared-->>Onboarding: ComposeEmail reads prepared/facilities.md
  Onboarding->>role_manager: ReviewEmail: asks reviewEmail
  role_manager-->>Onboarding: answers reviewEmail
  Onboarding->>role_people_ops: ReviewEmail: asks withdrawReviewEmail
  role_people_ops-->>Onboarding: answers withdrawReviewEmail
  Note over Onboarding: again: ReviewEmail —changesAsked→ WriteEmail
  Onboarding->>role_people_ops: WaitToSend: asks withdrawWaitToSend
  role_people_ops-->>Onboarding: answers withdrawWaitToSend
  Onboarding->>role_people_ops: SendEmail: asks sendEmail
  role_people_ops-->>Onboarding: answers sendEmail
  Onboarding->>role_people_ops: WaitDayOne: asks withdrawWaitDayOne
  role_people_ops-->>Onboarding: answers withdrawWaitDayOne
  Note over Onboarding: BuddyStage
  Onboarding->>role_buddy: MeetNewHire: asks meetNewHire
  role_buddy-->>Onboarding: answers meetNewHire
  Onboarding->>role_people_ops: AssignBuddy: asks assignBuddy
  role_people_ops-->>Onboarding: answers assignBuddy
  Note over Onboarding: again: MeetNewHire —buddyRefused→ AssignBuddy
  Note over Onboarding: again: AssignBuddy —assigned→ MeetNewHire
  Note over Onboarding: SurveyStage
  Onboarding->>role_new_hire: Survey: asks survey
  role_new_hire-->>Onboarding: answers survey
  Onboarding->>role_people_ops: RemindNewHire: asks remindNewHire
  role_people_ops-->>Onboarding: answers remindNewHire
  Onboarding->>role_people_ops: FollowUp: asks followUp
  role_people_ops-->>Onboarding: answers followUp
  Note over Onboarding: again: Survey —surveyOverdue→ RemindNewHire
  Note over Onboarding: again: RemindNewHire —reminded→ Survey
  Note over Onboarding: again: RemindNewHire —notReminded→ Survey
  Note over Onboarding: again: TellManager —managerTold→ WaitToSend
  Note over Onboarding: again: TellReviewOverdue —overdueTold→ WaitToSend
```

