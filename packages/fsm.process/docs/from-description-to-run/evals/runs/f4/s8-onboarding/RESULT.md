# RESULT

Verified with stand-ins, no real agent tried: 2 process(es) compiled by the Formalize3 compiler from `model.json` (2856 lines) into 44 files (13851 lines). 35 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Onboarding, TeamPart
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Onboarding 74 pairs, 30 covering routes; TeamPart 28 pairs, 16 covering routes; 9 ms)
cases: ok (35 table leaves, 14242 cases, 34 from cases.json; 2 events produced only with route data; 515 ms)
  paths-needed: 35 crossings, 33 covered, 2 no path checks; keep 3 of 36 paths: left-open, team-part-ask-contract-contract-given-twice, tell-new-date-teams-told-once
  NEEDED      Onboarding: parameter laptopChoice of TeamPart (Teams → TeamPart/WhichTeam): no path checks it where it is used
  NEEDED      Onboarding: parameter contractFile of TeamPart (Teams → TeamPart/WhichTeam): no path checks it where it is used
  branches: 9 decision branches, 8 taken by a path
  BRANCH      TeamPart/WhichTeam:forFacilities: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
PASS       assign-buddy-assigned (completed)
PASS       assign-buddy-cancelled (cancelled)
PASS       cancelled (cancelled)
PASS       check-request-cancelled (cancelled)
PASS       complete-request-cancelled-asked-again (cancelled)
PASS       complete-request-cancelled (cancelled)
PASS       complete-request-resubmitted-sets-2-no-buddy (cancelled)
PASS       complete-request-resubmitted-sets (completed)
PASS       complete-request-resubmitted (completed)
PASS       completed (completed)
PASS       email-rounds-bound (completed)
PASS       email-rounds-twice (cancelled)
PASS       fill-request-cancelled-asked-again (cancelled)
PASS       fill-request-cancelled (cancelled)
PASS       left-open (leftOpen)
PASS       remind-survey-left-open (leftOpen)
PASS       remind-survey-reminded (completed)
PASS       replace-buddy-no-other-buddy (completed)
PASS       replace-buddy-replaced-once (completed)
PASS       review-email-not-reviewed (completed)
PASS       schedule-follow-up-follow-up-scheduled (completed)
PASS       schedule-follow-up-left-open (leftOpen)
PASS       send-email-cancelled (cancelled)
PASS       settle-escalation-cancelled-2 (cancelled)
PASS       settle-escalation-cancelled (cancelled)
PASS       team-part-ask-contract-contract-given-twice (completed)
PASS       team-part-settle-stock-other-picked-twice (completed)
PASS       team-part-settle-stock-wait-chosen (completed)
PASS       teams-cancelled (cancelled)
PASS       tell-manager-cancelled (cancelled)
PASS       tell-new-date-cancelled (cancelled)
PASS       tell-new-date-teams-told-once (completed)
PASS       wait-to-send-cancelled-asked-again (cancelled)
PASS       wait-to-send-cancelled (cancelled)
PASS       write-email-cancelled (cancelled)
AMBIGUOUS  cancelled: its checks also pass on fill-request-cancelled-asked-again (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  completed: its checks also pass on team-part-ask-contract-contract-given-twice (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
  unproved  Onboarding: 18 of 74 pair(s) no path's trace takes, each on a covering route: Request/CompleteRequest:reask, Preparation/Teams:childFailed, Preparation/SettleEscalation:reask, Preparation/AnyConfirmed:noneConfirmed, WelcomeEmail/ReviewEmail:cancelled, WelcomeEmail/ReviewEmail:reask, Preparation/TellNewDate:reask, TellManager:reask, SendEmail:reask, WaitDayOne:cancelled, WaitDayOne:reask, AssignBuddy:reask …
  unproved  TeamPart: 14 of 28 pair(s) no path's trace takes, each on a covering route: ItPart/OrderLaptop:unconfirmed, ItPart/OrderLaptop:reask, PrepareDesk:refused, PrepareDesk:unconfirmed, PrepareDesk:reask, PayrollPart/RegisterContract:refused, PayrollPart/RegisterContract:unconfirmed, PayrollPart/RegisterContract:reask, ItPart/SettleStock:refused, ItPart/SettleStock:unconfirmed, ItPart/SettleStock:reask, PayrollPart/AskContract:refused …
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the waits pass at once: every path no deadline ends;

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Onboarding/ReadRating: goodRating → the end completed: sent as completed
EVENT   Onboarding/HoldFollowUp: followUpHeld → the end completed: sent as completed
EVENT   TeamPart/OrderLaptop: overdue → the end unconfirmed: sent as unconfirmed
EVENT   TeamPart/SettleStock: overdue → the end unconfirmed: sent as unconfirmed
EVENT   TeamPart/PrepareDesk: overdue → the end unconfirmed: sent as unconfirmed
EVENT   TeamPart/AskContract: overdue → the end unconfirmed: sent as unconfirmed
EVENT   TeamPart/RegisterContract: overdue → the end unconfirmed: sent as unconfirmed
```

## Findings

None is open.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `completed` | `completed` | the shortest route to the end `completed` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `left-open` | `leftOpen` | the shortest route to the end `leftOpen` |
| `email-rounds-bound` | `completed` | loop `emailRounds` taken 2 time(s), then `roundsSpent` |
| `complete-request-resubmitted` | `completed` | `CompleteRequest` sends `resubmitted` back to `CheckRequest` twice, the second round with the same answers |
| `tell-new-date-teams-told-once` | `completed` | `TellNewDate` sends `teamsTold` back to `SetDates` once |
| `assign-buddy-assigned` | `completed` | `AssignBuddy` sends `assigned` back to `WaitDayOne` once |
| `replace-buddy-replaced-once` | `completed` | `ReplaceBuddy` sends `replaced` back to `MeetNewHire` once |
| `replace-buddy-no-other-buddy` | `completed` | `ReplaceBuddy` sends `noOtherBuddy` back to `WaitWeekEnd` once |
| `remind-survey-reminded` | `completed` | `RemindSurvey` sends `reminded` back to `AnswerSurvey` twice, the second round with the same answers |
| `schedule-follow-up-follow-up-scheduled` | `completed` | `ScheduleFollowUp` sends `followUpScheduled` back to `HoldFollowUp` twice, the second round with the same answers |
| `fill-request-cancelled` | `cancelled` | `FillRequest` is cancelled: `cancelled` |
| `teams-cancelled` | `cancelled` | `Teams` is cancelled: `cancelled` (speculative) |
| `wait-to-send-cancelled` | `cancelled` | `WaitToSend` is cancelled: `cancelled` |
| `check-request-cancelled` | `cancelled` | `CheckRequest` sends `cancelled`, declined |
| `complete-request-cancelled` | `cancelled` | `CompleteRequest` sends `cancelled`, declined |
| `settle-escalation-cancelled` | `cancelled` | `SettleEscalation` sends `cancelled` |
| `settle-escalation-cancelled-2` | `cancelled` | `SettleEscalation` sends `cancelled`, declined |
| `tell-new-date-cancelled` | `cancelled` | `TellNewDate` sends `cancelled`, declined |
| `write-email-cancelled` | `cancelled` | `WriteEmail` sends `cancelled`, declined |
| `review-email-not-reviewed` | `completed` | `ReviewEmail` sends `notReviewed`, declined |
| `tell-manager-cancelled` | `cancelled` | `TellManager` sends `cancelled`, declined |
| `send-email-cancelled` | `cancelled` | `SendEmail` sends `cancelled`, declined |
| `assign-buddy-cancelled` | `cancelled` | `AssignBuddy` sends `cancelled`, declined |
| `remind-survey-left-open` | `leftOpen` | `RemindSurvey` sends `leftOpen`, declined |
| `schedule-follow-up-left-open` | `leftOpen` | `ScheduleFollowUp` sends `leftOpen`, declined |
| `complete-request-resubmitted-sets` | `completed` | `CompleteRequest` sets `buddyName` where `has(answer.buddyName)` |
| `email-rounds-twice` | `cancelled` | loop `emailRounds` taken twice, then left before its bound |
| `team-part-settle-stock-other-picked-twice` | `completed` | one TeamPart: `SettleStock` sends `otherPicked` back to `OrderLaptop` twice, on the route of `completed` |
| `team-part-ask-contract-contract-given-twice` | `completed` | one TeamPart: `AskContract` sends `contractGiven` back to `RegisterContract` twice, on the route of `completed` |
| `team-part-settle-stock-wait-chosen` | `completed` | one TeamPart: `SettleStock` sends `waitChosen`, on the route of `completed` |
| `complete-request-resubmitted-sets-2-no-buddy` | `cancelled` | `CompleteRequest` sets `buddyName` where not `has(answer.buddyName)`; there `BuddyNamed` sends `noBuddy` |
| `tell-new-date-teams-told-none-none-confirmed` | `cancelled` | `TellNewDate` sends `teamsTold` back to `SetDates` twice, the second round with the same answers, with no child reaching the join; there `AnyConfirmed` sends `noneConfirmed` (speculative) |
| `wait-to-send-cancelled-asked-again` | `cancelled` | `WaitToSend` is cancelled: `cancelled`; asked again first (a needed answer left blank, a cancel declined): `WriteEmail`, `WaitToSend` (speculative) |
| `fill-request-cancelled-asked-again` | `cancelled` | `FillRequest` is cancelled: `cancelled`; asked again first (a needed answer left blank, a cancel declined): `FillRequest` (speculative) |
| `complete-request-cancelled-asked-again` | `cancelled` | `CompleteRequest` sends `cancelled`, declined; asked again first (a needed answer left blank, a cancel declined): `CheckRequest` (speculative) |

Speculative paths dropped after the run (a child's own route, a child stopping short or failing: the replay does not follow children, so such a path is kept only when it passes):

```
tell-new-date-teams-told-none-none-confirmed: FAIL       tell-new-date-teams-told-none-none-confirmed (route Teams:notConfirmed: not found after SetDates;route Escalate:escalated: not found after SetDates;route SettleEscalation:moved: not found after SetDates)
```

Notes:
- no writer of confirmedTeams before it is read
- path any-confirmed-none-confirmed dropped: not realizable by the generated data (AnyConfirmed sends someConfirmed, not noneConfirmed)
- path any-confirmed-none-confirmed-once dropped: not realizable by the generated data (AnyConfirmed sends someConfirmed, not noneConfirmed)
- path fill-request-submitted-sets-2 dropped: not realizable by the generated data (CheckRequest sends reask, not complete)
- path team-part-order-laptop-unconfirmed-late dropped: not realizable by the generated data (Teams: TeamPart never sends OrderLaptop:unconfirmed (eStock:otherPicked > OrderLaptop:outOfStock > SettleStock:otherPicked > OrderLaptop:outOfStock > SettleStock:otherPicked > OrderLaptop:outOfStock > SettleStock:otherPicked > OrderLaptop:outOfStock > SettleStock:otherPicked > OrderLaptop:outOfStock > SettleStock:otherPicked > OrderLaptop ends refused))
- path team-part-order-laptop-unconfirmed-late-elsewhere dropped: not realizable by the generated data (AnyConfirmed sends someConfirmed, not noneConfirmed)
- path team-part-settle-stock-refused dropped: not realizable by the generated data (Teams: TeamPart never sends SettleStock:refused (rLaptop:outOfStock > SettleStock:otherPicked > OrderLaptop:outOfStock > SettleStock:otherPicked > OrderLaptop:outOfStock > SettleStock:otherPicked > OrderLaptop:outOfStock > SettleStock:otherPicked > OrderLaptop:outOfStock > SettleStock:otherPicked > OrderLaptop:outOfStock > SettleStock ends refused))
- path team-part-settle-stock-refused-elsewhere dropped: not realizable by the generated data (AnyConfirmed sends someConfirmed, not noneConfirmed)
- path team-part-settle-stock-unconfirmed-late dropped: not realizable by the generated data (Teams: TeamPart never sends SettleStock:unconfirmed (rLaptop:outOfStock > SettleStock:otherPicked > OrderLaptop:outOfStock > SettleStock:otherPicked > OrderLaptop:outOfStock > SettleStock:otherPicked > OrderLaptop:outOfStock > SettleStock:otherPicked > OrderLaptop:outOfStock > SettleStock:otherPicked > OrderLaptop:outOfStock > SettleStock ends refused))
- path team-part-settle-stock-unconfirmed-late-elsewhere dropped: not realizable by the generated data (AnyConfirmed sends someConfirmed, not noneConfirmed)
- path team-part-prepare-desk-refused dropped: not realizable by the generated data (Teams: TeamPart never sends PrepareDesk:refused (WhichTeam:forFacilities > PrepareDesk ends refused))
- path team-part-prepare-desk-refused-elsewhere dropped: not realizable by the generated data (AnyConfirmed sends someConfirmed, not noneConfirmed)
- path team-part-prepare-desk-unconfirmed-late dropped: not realizable by the generated data (Teams: TeamPart never sends PrepareDesk:unconfirmed (WhichTeam:forFacilities > PrepareDesk ends refused))
- path team-part-prepare-desk-unconfirmed-late-elsewhere dropped: not realizable by the generated data (AnyConfirmed sends someConfirmed, not noneConfirmed)
- path team-part-ask-contract-refused dropped: not realizable by the generated data (Teams: TeamPart never sends AskContract:refused (ct:contractGiven > RegisterContract:contractMissing > AskContract:contractGiven > RegisterContract:contractMissing > AskContract:contractGiven > RegisterContract:contractMissing > AskContract:contractGiven > RegisterContract:contractMissing > AskContract:contractGiven > RegisterContract ends refused))
- path team-part-ask-contract-refused-elsewhere dropped: not realizable by the generated data (AnyConfirmed sends someConfirmed, not noneConfirmed)
- path team-part-ask-contract-unconfirmed-late dropped: not realizable by the generated data (Teams: TeamPart never sends AskContract:unconfirmed (ct:contractGiven > RegisterContract:contractMissing > AskContract:contractGiven > RegisterContract:contractMissing > AskContract:contractGiven > RegisterContract:contractMissing > AskContract:contractGiven > RegisterContract:contractMissing > AskContract:contractGiven > RegisterContract ends refused))
- path team-part-ask-contract-unconfirmed-late-elsewhere dropped: not realizable by the generated data (AnyConfirmed sends someConfirmed, not noneConfirmed)
- path team-part-register-contract-refused dropped: not realizable by the generated data (Teams: TeamPart never sends RegisterContract:refused (ct:contractGiven > RegisterContract:contractMissing > AskContract:contractGiven > RegisterContract:contractMissing > AskContract:contractGiven > RegisterContract:contractMissing > AskContract:contractGiven > RegisterContract:contractMissing > AskContract:contractGiven > RegisterContract ends refused))
- path team-part-register-contract-refused-elsewhere dropped: not realizable by the generated data (AnyConfirmed sends someConfirmed, not noneConfirmed)
- path team-part-register-contract-unconfirmed-late dropped: not realizable by the generated data (Teams: TeamPart never sends RegisterContract:unconfirmed (ct:contractGiven > RegisterContract:contractMissing > AskContract:contractGiven > RegisterContract:contractMissing > AskContract:contractGiven > RegisterContract:contractMissing > AskContract:contractGiven > RegisterContract:contractMissing > AskContract:contractGiven > RegisterContract ends refused))
- path team-part-register-contract-unconfirmed-late-elsewhere dropped: not realizable by the generated data (AnyConfirmed sends someConfirmed, not noneConfirmed)
- path any-confirmed-none-confirmed-none dropped: not realizable by the generated data (SettleEscalation sends reask, not moved)
- path any-confirmed-none-confirmed-once-none dropped: not realizable by the generated data (Teams sends notConfirmed, not allConfirmed)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `whoWithdraws` | Who records that the offer was withdrawn, which cancels the onboarding before day one? | People Ops records the withdrawal, whoever first hears of it. The text does not say who, but People Ops owns the process. | assume | Onboarding.cancel (role people-ops), and the decline of People Ops' forms before day one. |
| `surveyMissing` | What happens when the new hire does not answer the survey, or a needed follow-up is not held? | Neither option as worded. The onboarding stays open and not complete: People Ops reminds the new hire, or gets the follow-up scheduled, until it is done. The text makes completion depend on this ('complete when the survey is in and, if needed, the follow-up is held'), and cancellation is for a withdrawn offer, so it must end as neither complete nor cancelled. | assume | AnswerSurvey surveyMissing → RemindSurvey → AnswerSurvey, until the survey is in; HoldFollowUp followUpNotHeld → ScheduleFollowUp → HoldFollowUp; the end leftOpen when People Ops stops pursuing it. |
| `buddyAbsent` | What happens when the buddy cannot meet the new hire on day one? | People Ops assigns another buddy, because the purpose of step 5 is that someone meets the new hire on day one, and People Ops already assigns a buddy when none is named. | assume | MeetNewHire notMet → ReplaceBuddy → MeetNewHire. |
| `managerNoReview` | What happens when the manager turns the review of the welcome email down? | It goes out as it stands and People Ops tells the manager. This takes 'turns the review down' to mean the manager declines to review; rejecting the draft is a request for changes, limited to two rounds. A missing review should not stop the onboarding or delay the email. | assume | ReviewEmail notReviewed → TellManager → WaitToSend. |
| `confirmedTeamsAfterMove` | When the start date moves, do the teams that already confirmed have to confirm again? | No, only the teams that have not confirmed need to confirm. Those already confirmed are told the new date, since their work does not normally need redoing. | assume | Teams.skipIf spares the confirmed teams; AnyConfirmed → TellNewDate tells them the new date. |
| `teamRefuses` | When a team says before the deadline that it cannot do its part, is that escalated too? | Yes, escalate to the Head of People as for a team that has not confirmed, without waiting for the deadline, because that leaves more time to move the date or cancel. This applies only when a team really cannot do its part: an out-of-stock laptop and a missing contract file follow their own steps. | assume | TeamPart's end refused → Teams notConfirmed → Escalate; outOfStock → SettleStock and contractMissing → AskContract keep their own steps. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- Waiting for a laptop lasts one day, not until the next working day; over a weekend IT is asked again on the weekend, and a deadline passing during the wait is seen when the wait ends.: A wait takes a fixed duration or a time computed from data, and the model has no current time to count working days from. (source: "waiting means IT tries again the next working day")
- A team that had not confirmed starts its part over after the start date moves: a laptop model picked or a contract file given meanwhile is asked for again.: The deadline over the three parallel parts is kept inside each part, which ends when it passes; a new start date runs a new part. (source: "and the process continues with the new date")
- The process writes the escalation to the Head of People by itself, on People Ops' behalf.: The source gives People Ops no choice there: the escalation follows from the date alone. (source: "People Ops escalates to the Head of People")

## Assumptions and ambiguities

- One run is one new employee, started by the hiring manager once the offer is signed.: The source uses the checklist per employee and its first step is the manager's. (source: "Use this checklist for every new employee from the signed offer to the end of their first week")
- Working days are Monday to Friday, without public holidays; times are 09:00 UTC; the end of the week is the Friday.: The source names no calendar, time or time zone. (source: "three working days before the start date")
- A missing buddy is assigned once the welcome email is out, before day one.: The buddy meets the new hire on day one, so they must be known by then. (source: "If no buddy was named, People Ops assigns one from the team")
- The signed contract file is given, if at all, when the run starts.: The source does not list it in the request, only that it may not be attached. (source: "if it is not attached, Payroll asks People Ops for it")
- A moved start date is later than the one it replaces.: The date moves because a team needs more time. (source: "moves the start date")
- People Ops decides when a survey is overdue: they turn the open survey form down, which brings the reminder. No timer does it.: The owner wants reminders until the survey is in; neither the source nor the owner gives an interval. (source: "the new hire answers a short survey")
- When People Ops finds no other buddy either, the onboarding goes on to the survey.: Completion depends on the survey and the follow-up only. (source: "the onboarding is complete when the survey is in and, if needed, the follow-up is held")
- The manager declining to choose about an out-of-stock laptop, or People Ops declining to give the contract file, is escalated like a team that cannot do its part.: The team cannot go on without that answer. (source: "If any of the three teams has not confirmed")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 2856 lines of JSON; 2 process(es), 35 leaves (0 agent), 43 states with composites;
- library: 44 generated files, 13851 lines; 36 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Onboarding
sequenceDiagram
  participant Onboarding as Onboarding
  actor role_hiring_manager as hiring-manager
  actor role_people_ops as people-ops
  participant Shared as Run's shared data
  participant TeamPart as TeamPart
  actor role_it as it
  actor role_facilities as facilities
  actor role_payroll as payroll
  actor role_head_of_people as head-of-people
  actor role_buddy as buddy
  actor role_new_hire as new-hire
  Note over Onboarding: Request
  Onboarding->>role_hiring_manager: FillRequest: asks fillRequest
  role_hiring_manager-->>Onboarding: answers fillRequest
  Onboarding->>role_people_ops: FillRequest: asks withdrawFillRequest
  role_people_ops-->>Onboarding: answers withdrawFillRequest
  Onboarding->>role_people_ops: CheckRequest: asks checkRequest
  role_people_ops-->>Onboarding: answers checkRequest
  Onboarding->>role_hiring_manager: CompleteRequest: asks completeRequest
  role_hiring_manager-->>Onboarding: answers completeRequest
  Onboarding->>role_people_ops: CompleteRequest: asks withdrawCompleteRequest
  role_people_ops-->>Onboarding: answers withdrawCompleteRequest
  Note over Onboarding: again: CompleteRequest —resubmitted→ CheckRequest
  Note over Onboarding: Preparation
  Onboarding->>role_people_ops: Teams: asks withdrawTeams
  role_people_ops-->>Onboarding: answers withdrawTeams
  Shared-->>Onboarding: Teams reads confirmed/*.md
  loop each item of constants.teams
    Onboarding->>+TeamPart: Teams spawns TeamPart (owner, hireName, jobRole, hireTeam, startDate, laptopChoice, contractFile, confirmBy)
      Note over TeamPart: ItPart
      TeamPart->>role_it: OrderLaptop: asks orderLaptop
      role_it-->>TeamPart: answers orderLaptop
      TeamPart->>role_hiring_manager: SettleStock: asks settleStock
      role_hiring_manager-->>TeamPart: answers settleStock
      Note over TeamPart: again: SettleStock —otherPicked→ OrderLaptop
      Note over TeamPart: again: WaitForStock —nextDay→ OrderLaptop
      TeamPart->>role_facilities: PrepareDesk: asks prepareDesk
      role_facilities-->>TeamPart: answers prepareDesk
      Note over TeamPart: PayrollPart
      TeamPart->>role_payroll: RegisterContract: asks registerContract
      role_payroll-->>TeamPart: answers registerContract
      TeamPart->>role_people_ops: AskContract: asks askContract
      role_people_ops-->>TeamPart: answers askContract
      Note over TeamPart: again: AskContract —contractGiven→ RegisterContract
      TeamPart->>Shared: PublishConfirmation writes confirmed/*.md
      Note over TeamPart: again: PrepareDesk —deskReady→ PublishConfirmation
      Note over TeamPart: again: PayrollPart —registered→ PublishConfirmation
    TeamPart-->>-Onboarding: refused | unconfirmed | confirmed (Teams joins)
  end
  Shared-->>Onboarding: Escalate reads confirmed/*.md
  Shared-->>Onboarding: Escalate reads confirmed/facilities.md
  Shared-->>Onboarding: Escalate reads confirmed/it.md
  Shared-->>Onboarding: Escalate reads confirmed/payroll.md
  Onboarding->>role_head_of_people: SettleEscalation: asks settleEscalation
  role_head_of_people-->>Onboarding: answers settleEscalation
  Onboarding->>role_people_ops: SettleEscalation: asks withdrawSettleEscalation
  role_people_ops-->>Onboarding: answers withdrawSettleEscalation
  Onboarding->>role_people_ops: TellNewDate: asks tellNewDate
  role_people_ops-->>Onboarding: answers tellNewDate
  Note over Onboarding: again: AnyConfirmed —noneConfirmed→ SetDates
  Note over Onboarding: again: TellNewDate —teamsTold→ SetDates
  Shared-->>Onboarding: GatherConfirmations reads confirmed/facilities.md
  Shared-->>Onboarding: GatherConfirmations reads confirmed/it.md
  Shared-->>Onboarding: GatherConfirmations reads confirmed/payroll.md
  Note over Onboarding: WelcomeEmail
  Onboarding->>role_people_ops: WriteEmail: asks writeEmail
  role_people_ops-->>Onboarding: answers writeEmail
  Onboarding->>role_hiring_manager: ReviewEmail: asks reviewEmail
  role_hiring_manager-->>Onboarding: answers reviewEmail
  Onboarding->>role_people_ops: ReviewEmail: asks withdrawReviewEmail
  role_people_ops-->>Onboarding: answers withdrawReviewEmail
  Note over Onboarding: again: ReviewEmail —changesAsked→ WriteEmail
  Onboarding->>role_people_ops: WaitToSend: asks withdrawWaitToSend
  role_people_ops-->>Onboarding: answers withdrawWaitToSend
  Onboarding->>role_people_ops: TellManager: asks tellManager
  role_people_ops-->>Onboarding: answers tellManager
  Onboarding->>role_people_ops: SendEmail: asks sendEmail
  role_people_ops-->>Onboarding: answers sendEmail
  Onboarding->>role_people_ops: WaitDayOne: asks withdrawWaitDayOne
  role_people_ops-->>Onboarding: answers withdrawWaitDayOne
  Onboarding->>role_people_ops: AssignBuddy: asks assignBuddy
  role_people_ops-->>Onboarding: answers assignBuddy
  Onboarding->>role_buddy: MeetNewHire: asks meetNewHire
  role_buddy-->>Onboarding: answers meetNewHire
  Onboarding->>role_people_ops: ReplaceBuddy: asks replaceBuddy
  role_people_ops-->>Onboarding: answers replaceBuddy
  Note over Onboarding: Survey
  Onboarding->>role_new_hire: AnswerSurvey: asks answerSurvey (or people-ops)
  role_new_hire-->>Onboarding: answers answerSurvey
  Onboarding->>role_people_ops: RemindSurvey: asks remindSurvey
  role_people_ops-->>Onboarding: answers remindSurvey
  Onboarding->>role_people_ops: HoldFollowUp: asks holdFollowUp
  role_people_ops-->>Onboarding: answers holdFollowUp
  Onboarding->>role_people_ops: ScheduleFollowUp: asks scheduleFollowUp
  role_people_ops-->>Onboarding: answers scheduleFollowUp
  Note over Onboarding: again: RemindSurvey —reminded→ AnswerSurvey
  Note over Onboarding: again: ScheduleFollowUp —followUpScheduled→ HoldFollowUp
  Note over Onboarding: again: WelcomeEmail —notReviewed→ TellManager
  Note over Onboarding: again: TellManager —managerTold→ WaitToSend
  Note over Onboarding: again: AssignBuddy —assigned→ WaitDayOne
  Note over Onboarding: again: ReplaceBuddy —replaced→ MeetNewHire
  Note over Onboarding: again: ReplaceBuddy —noOtherBuddy→ WaitWeekEnd
```

