# RESULT

Verified with stand-ins, no real agent tried: 2 process(es) compiled by the Formalize3 compiler from `model.json` (3237 lines) into 58 files (16912 lines). 50 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Onboarding, TeamPreparation
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Onboarding 81 pairs, 32 covering routes; TeamPreparation 35 pairs, 16 covering routes; 10 ms)
cases: ok (45 table leaves, 17793 cases, 46 from cases.json; 1 events produced only with route data; 639 ms)
  paths-needed: 38 crossings, 36 covered, 2 no path checks; keep 2 of 39 paths: complete-request-abandoned-asked-again, resume-part-meeting-again
  NEEDED      Onboarding: parameter requestedLaptop of TeamPreparation (PrepareTeams → TeamPreparation/PickWork): no path checks it where it is used
  NEEDED      Onboarding: parameter attachedContract of TeamPreparation (PrepareTeams → TeamPreparation/PickWork): no path checks it where it is used
  branches: 17 decision branches, 15 taken by a path
  BRANCH      Onboarding/CheckSendingDay:late: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      TeamPreparation/CheckContract:contractMissing: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
PASS       answer-survey-survey-refused (completed)
PASS       as-given (completed)
PASS       assign-buddy-buddy-assigned (completed)
PASS       assign-buddy-cancelled (cancelled)
PASS       cancelled (cancelled)
PASS       change-rounds-bound (completed)
PASS       change-rounds-twice (cancelled)
PASS       complete-request-abandoned-asked-again (cancelled)
PASS       complete-request-abandoned (cancelled)
PASS       complete-request-resubmitted-once (completed)
PASS       complete-request-resubmitted-sets-2 (completed)
PASS       complete-request-resubmitted-sets-incomplete (cancelled)
PASS       completed (completed)
PASS       decide-escalation-date-moved-once (completed)
PASS       decide-escalation-head-cancelled-2 (cancelled)
PASS       decide-escalation-head-cancelled (cancelled)
PASS       fill-request-cancelled-asked-again (cancelled)
PASS       fill-request-cancelled (cancelled)
PASS       fill-request-requested-no-contract-sets-2-incomplete (cancelled)
PASS       fill-request-requested-no-contract (completed)
PASS       fill-request-requested-sets-2-incomplete (cancelled)
PASS       not-completed (notCompleted)
PASS       prepare-teams-cancelled (cancelled)
PASS       resume-part-meeting-again (completed)
PASS       return-request-cancelled (cancelled)
PASS       review-email-abandoned (cancelled)
PASS       send-email-cancelled (cancelled)
PASS       settle-follow-up-closed-open-2 (notCompleted)
PASS       settle-follow-up-closed-open (notCompleted)
PASS       settle-follow-up-taken-up-again (completed)
PASS       settle-refusal-closed-open (notCompleted)
PASS       team-preparation-choose-laptop-turned-down-elsewhere (completed)
PASS       team-preparation-choose-laptop-wait-chosen (completed)
PASS       team-preparation-order-laptop-out-of-stock (completed)
PASS       team-preparation-prepare-desk-turned-down-elsewhere (completed)
PASS       team-preparation-register-contract-turned-down-elsewhere (completed)
PASS       wait-to-send-cancelled-asked-again (cancelled)
PASS       wait-to-send-cancelled (cancelled)
PASS       write-email-cancelled (cancelled)
AMBIGUOUS  cancelled: its checks also pass on fill-request-cancelled-asked-again (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
  unproved  Onboarding: 28 of 81 pair(s) no path's trace takes, each on a covering route: PrepareTeams:childFailed, WelcomeEmail/WriteEmail:deadlinePassed, DecideEscalation:reask, Intake/CompleteRequest:reask, WelcomeEmail/WriteEmailLate:sendingDayCame, WelcomeEmail/CheckSendingDay:late, WelcomeEmail/WriteLateEmail:writtenLate, WelcomeEmail/WriteLateEmail:cancelled, WelcomeEmail/WriteLateEmail:reask, WelcomeEmail/ReviewEmail:deadlinePassed, WelcomeEmail/ReviewEmail:reask, WelcomeEmail/ReviewLateEmail:emailApproved …
  unproved  TeamPreparation: 15 of 35 pair(s) no path's trace takes, each on a covering route: Laptop/OrderLaptop:deadlinePassed, Laptop/OrderLaptop:reask, PrepareDesk:deadlinePassed, PrepareDesk:reask, Laptop/ChooseLaptop:deadlinePassed, Laptop/ChooseLaptop:reask, Laptop/OrderLaptopLate:unconfirmed, PrepareDeskLate:unconfirmed, Contract/RegisterContract:deadlinePassed, Contract/RegisterContract:reask, Contract/ProvideContract:turnedDown, Contract/ProvideContract:unconfirmed …
(the paths a deadline ends, the timers shortened:)
PASS       late-rounds-bound (completed)
PASS       late-rounds-twice (cancelled)
PASS       review-email-late-review-time-over-sent-as-it-stands (cancelled)
PASS       review-late-email-abandoned (cancelled)
PASS       review-late-email-email-approved (completed)
PASS       review-late-email-late-review-time-over-sent-as-it-stands (cancelled)
PASS       team-preparation-choose-laptop-deadline-passed-late-elsewhere (completed)
PASS       team-preparation-order-laptop-deadline-passed-late-elsewhere (completed)
PASS       team-preparation-prepare-desk-deadline-passed-late-elsewhere (completed)
PASS       team-preparation-register-contract-deadline-passed-late-elsewhere (completed)
PASS       write-late-email-cancelled (cancelled)
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the waits pass at once: every path no deadline ends;
- the forms' deadlines pass too: `late-rounds-bound`, `write-late-email-cancelled`, `review-late-email-email-approved`, `review-late-email-abandoned`, `late-rounds-twice`, `team-preparation-order-laptop-deadline-passed-late-elsewhere`, `team-preparation-choose-laptop-deadline-passed-late-elsewhere`, `team-preparation-prepare-desk-deadline-passed-late-elsewhere`, `team-preparation-register-contract-deadline-passed-late-elsewhere`, `review-email-late-review-time-over-sent-as-it-stands`, `review-late-email-late-review-time-over-sent-as-it-stands`.

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Onboarding/FillRequest: abandoned → the end cancelled: sent as cancelled
EVENT   Onboarding/CompleteRequest: abandoned → the end cancelled: sent as cancelled
EVENT   Onboarding/DecideEscalation: headCancelled → the end cancelled: sent as cancelled
EVENT   Onboarding/ReviewEmail: abandoned → the end cancelled: sent as cancelled
EVENT   Onboarding/ReviewLateEmail: abandoned → the end cancelled: sent as cancelled
EVENT   Onboarding/CheckRating: ratingFine → the end completed: sent as completed
EVENT   Onboarding/HoldFollowUp: followUpHeld → the end completed: sent as completed
EVENT   Onboarding/SettleRefusal: closedOpen → the end notCompleted: sent as notCompleted
EVENT   Onboarding/SettleFollowUp: closedOpen → the end notCompleted: sent as notCompleted
EVENT   TeamPreparation/OrderLaptop: teamDeclined → the end turnedDown: sent as turnedDown
EVENT   TeamPreparation/ChooseLaptop: teamDeclined → the end turnedDown: sent as turnedDown
EVENT   TeamPreparation/PrepareDesk: teamDeclined → the end turnedDown: sent as turnedDown
EVENT   TeamPreparation/ProvideContract: teamDeclined → the end turnedDown: sent as turnedDown
EVENT   TeamPreparation/ProvideContract: limitPassed → the end unconfirmed: sent as unconfirmed
EVENT   TeamPreparation/RegisterContract: teamDeclined → the end turnedDown: sent as turnedDown
EVENT   TeamPreparation/OrderLaptopLate: limitPassed → the end unconfirmed: sent as unconfirmed
EVENT   TeamPreparation/ChooseLaptopLate: limitPassed → the end unconfirmed: sent as unconfirmed
EVENT   TeamPreparation/PrepareDeskLate: limitPassed → the end unconfirmed: sent as unconfirmed
EVENT   TeamPreparation/RegisterContractLate: limitPassed → the end unconfirmed: sent as unconfirmed
```

## Findings

- unchecked `needed:Onboarding`: parameter requestedLaptop of TeamPreparation (PrepareTeams → TeamPreparation/PickWork): no path checks it where it is used
- unchecked `needed:Onboarding`: parameter attachedContract of TeamPreparation (PrepareTeams → TeamPreparation/PickWork): no path checks it where it is used

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `completed` | `completed` | the shortest route to the end `completed` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `not-completed` | `notCompleted` | the shortest route to the end `notCompleted` |
| `change-rounds-bound` | `completed` | loop `changeRounds` taken 2 time(s), then `roundsSpent` |
| `late-rounds-bound` | `completed` | loop `lateRounds` taken 2 time(s), then `roundsSpent` |
| `complete-request-resubmitted-once` | `completed` | `CompleteRequest` sends `resubmitted` back to `CheckRequest` once |
| `decide-escalation-date-moved-once` | `completed` | `DecideEscalation` sends `dateMoved` back to `PrepareTeams` once |
| `assign-buddy-buddy-assigned` | `completed` | `AssignBuddy` sends `buddyAssigned` back to `WaitDayOne` once |
| `answer-survey-survey-refused` | `completed` | `AnswerSurvey` sends `surveyRefused` back to `SettleRefusal` once |
| `settle-follow-up-taken-up-again` | `completed` | `SettleFollowUp` sends `takenUpAgain` back to `HoldFollowUp` twice, the second round with the same answers |
| `resume-part-meeting-again` | `completed` | `ResumePart` sends `meetingAgain` back to `MeetNewHire` twice, the second round with the same answers |
| `fill-request-cancelled` | `cancelled` | `FillRequest` is cancelled: `cancelled` |
| `prepare-teams-cancelled` | `cancelled` | `PrepareTeams` is cancelled: `cancelled` (speculative) |
| `wait-to-send-cancelled` | `cancelled` | `WaitToSend` is cancelled: `cancelled` |
| `fill-request-requested-no-contract` | `completed` | `FillRequest` sends `requestedNoContract` |
| `return-request-cancelled` | `cancelled` | `ReturnRequest` sends `cancelled`, declined |
| `complete-request-abandoned` | `cancelled` | `CompleteRequest` sends `cancelled` (`abandoned`), declined |
| `decide-escalation-head-cancelled` | `cancelled` | `DecideEscalation` sends `cancelled` (`headCancelled`) |
| `decide-escalation-head-cancelled-2` | `cancelled` | `DecideEscalation` sends `cancelled` (`headCancelled`), declined |
| `write-email-cancelled` | `cancelled` | `WriteEmail` sends `cancelled`, declined |
| `write-late-email-cancelled` | `cancelled` | `WriteLateEmail` sends `cancelled`, declined |
| `review-email-abandoned` | `cancelled` | `ReviewEmail` sends `cancelled` (`abandoned`), declined |
| `review-late-email-email-approved` | `completed` | `ReviewLateEmail` sends `emailApproved` |
| `review-late-email-abandoned` | `cancelled` | `ReviewLateEmail` sends `cancelled` (`abandoned`), declined |
| `send-email-cancelled` | `cancelled` | `SendEmail` sends `cancelled`, declined |
| `assign-buddy-cancelled` | `cancelled` | `AssignBuddy` sends `cancelled`, declined |
| `settle-refusal-closed-open` | `notCompleted` | `SettleRefusal` sends `notCompleted` (`closedOpen`), declined |
| `settle-follow-up-closed-open` | `notCompleted` | `SettleFollowUp` sends `notCompleted` (`closedOpen`) |
| `settle-follow-up-closed-open-2` | `notCompleted` | `SettleFollowUp` sends `notCompleted` (`closedOpen`), declined |
| `complete-request-resubmitted-sets-2` | `completed` | `CompleteRequest` sets `laptop` where not `has(answer.laptop)` |
| `change-rounds-twice` | `cancelled` | loop `changeRounds` taken twice, then left before its bound |
| `late-rounds-twice` | `cancelled` | loop `lateRounds` taken twice, then left before its bound |
| `team-preparation-order-laptop-out-of-stock` | `completed` | one TeamPreparation: `OrderLaptop` sends `outOfStock`, on the route of `completed` |
| `team-preparation-order-laptop-deadline-passed-late-elsewhere` | `completed` | one TeamPreparation: `OrderLaptop`'s deadline passes, on the route of `decide-escalation-date-moved` |
| `team-preparation-choose-laptop-wait-chosen` | `completed` | one TeamPreparation: `ChooseLaptop` sends `waitChosen`, on the route of `completed` |
| `team-preparation-choose-laptop-turned-down-elsewhere` | `completed` | one TeamPreparation: `ChooseLaptop` sends `turnedDown`, on the route of `decide-escalation-date-moved` |
| `team-preparation-choose-laptop-deadline-passed-late-elsewhere` | `completed` | one TeamPreparation: `ChooseLaptop`'s deadline passes, on the route of `decide-escalation-date-moved` |
| `team-preparation-prepare-desk-turned-down-elsewhere` | `completed` | one TeamPreparation: `PrepareDesk` sends `turnedDown`, on the route of `decide-escalation-date-moved` |
| `team-preparation-prepare-desk-deadline-passed-late-elsewhere` | `completed` | one TeamPreparation: `PrepareDesk`'s deadline passes, on the route of `decide-escalation-date-moved` |
| `team-preparation-register-contract-turned-down-elsewhere` | `completed` | one TeamPreparation: `RegisterContract` sends `turnedDown`, on the route of `decide-escalation-date-moved` |
| `team-preparation-register-contract-deadline-passed-late-elsewhere` | `completed` | one TeamPreparation: `RegisterContract`'s deadline passes, on the route of `decide-escalation-date-moved` |
| `review-email-late-review-time-over-sent-as-it-stands` | `cancelled` | `ReviewEmailLate` sends `reviewTimeOver` back to `WaitToSend` once; there `CheckSentAsItStands` sends `sentAsItStands` |
| `review-late-email-late-review-time-over-sent-as-it-stands` | `cancelled` | `ReviewLateEmailLate` sends `reviewTimeOver` back to `WaitToSend` once; there `CheckSentAsItStands` sends `sentAsItStands` |
| `fill-request-requested-sets-2-incomplete` | `cancelled` | `FillRequest` sets `hireName` where not `has(answer.hireName)`, `jobRole` where not `has(answer.jobRole)`, `team` where not `has(answer.team)`, `startDate` where not `has(answer.startDate)` and 2 more; there `CheckRequest` sends `incomplete` |
| `fill-request-requested-no-contract-sets-2-incomplete` | `cancelled` | `FillRequest` sets `hireName` where not `has(answer.hireName)`, `jobRole` where not `has(answer.jobRole)`, `team` where not `has(answer.team)`, `startDate` where not `has(answer.startDate)` and 2 more; there `CheckRequest` sends `incomplete` |
| `complete-request-resubmitted-sets-incomplete` | `cancelled` | `CompleteRequest` sets `hireName` where not `has(answer.hireName) && trim(answer.hireName) != ""`, `jobRole` where not `has(answer.jobRole) && trim(answer.jobRole) != ""`, `team` where not `has(answer.team) && trim(answer.team) != ""`, `startDate` where not `has(answer.startDate) && trim(answer.startDate) != ""` and 1 more; there `CheckRequest` sends `incomplete` |
| `as-given` | `completed` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `wait-to-send-cancelled-asked-again` | `cancelled` | `WaitToSend` is cancelled: `cancelled`; asked again first (a needed answer left blank, a cancel declined): `FillRequest`, `WriteEmail`, `WaitToSend` (speculative) |
| `fill-request-cancelled-asked-again` | `cancelled` | `FillRequest` is cancelled: `cancelled`; asked again first (a needed answer left blank, a cancel declined): `FillRequest` (speculative) |
| `complete-request-abandoned-asked-again` | `cancelled` | `CompleteRequest` sends `cancelled` (`abandoned`), declined; asked again first (a needed answer left blank, a cancel declined): `ReturnRequest` (speculative) |

Notes:
- no writer of hireName before it is read
- no writer of jobRole before it is read
- no writer of team before it is read
- no writer of startDate before it is read
- no writer of laptop before it is read
- no writer of refusedPart before it is read
- no writer of emailVerdict before it is read
- no writer of startTime before it is read
- no writer of receptionContact before it is read
- no writer of firstWeekSchedule before it is read
- no writer of changeRounds before it is read
- path team-preparation-provide-contract-turned-down dropped: not realizable by the generated data (PrepareTeams: TeamPreparation never sends ProvideContract:turnedDown)
- path team-preparation-provide-contract-turned-down-elsewhere dropped: not realizable by the generated data (PrepareTeams: TeamPreparation never sends ProvideContract:turnedDown)
- path team-preparation-provide-contract-unconfirmed-late dropped: not realizable by the generated data (PrepareTeams: TeamPreparation never sends ProvideContract:unconfirmed)
- path team-preparation-provide-contract-unconfirmed-late-elsewhere dropped: not realizable by the generated data (PrepareTeams: TeamPreparation never sends ProvideContract:unconfirmed)
- path decide-escalation-date-moved-none dropped: not realizable by the generated data (DecideEscalation sends reask, not dateMoved)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `who-cancels` | Who records that the offer was withdrawn, and so cancels the onboarding? | People Ops. This is practice, not text: the text says only that "the onboarding is cancelled if the offer is withdrawn at any point before day one". People Ops owns the process, so they record the withdrawal, whoever decided it. | fact | Onboarding.cancel, with role people ops, allowed before MeetNewHire |
| `team-refuses` | What happens when a team, or a person it waits for, says before the limit that it cannot do its part? | It goes to the Head of People once the other teams are done or out of time. The Head of People is the text's route for a team that has not confirmed (move the date or cancel), and asking again a team that has said it cannot do its part achieves nothing. | assume | TeamPreparation's end turnedDown; PrepareTeams' teamUnconfirmed leads to DecideEscalation |
| `moved-date` | When the start date is moved, do the teams that already confirmed have to confirm again? | No, only the teams that had not confirmed go on. An ordered laptop, a prepared desk and a registered contract normally carry over to a new date, and the text says "the process continues with the new date", not that it restarts. Any date change to the contract or desk booking is routine for the team that owns it and needs no new confirmation step. | assume | PrepareTeams.spawn.skipIf spares the teams whose confirmation is in the shared data |
| `short-notice` | What happens when the request comes in less than five working days before the start date? | It is escalated to the Head of People at once. The text's condition, "If any of the three teams has not confirmed five working days before the start date, People Ops escalates to the Head of People", is already met, and the text provides no shorter limit. | fact | confirmBy, already past, is the deadline of every form of TeamPreparation; it leads to DecideEscalation |
| `late-email` | What happens when the welcome email is not reviewed three working days before the start date? | It goes out on that day as it stands, and People Ops tells the manager. The purpose is that the new hire has the start details in time, so a slow review should not hold the email back, just as the text already sends it "as it stands" when review rounds run out. If that day has already passed when the email is written, give the manager until the end of that working day, then send it. | assume | ReviewEmail's deadline at sendAt; WriteEmail's deadline, WriteLateEmail, CheckSendingDay and ReviewLateEmail's deadline for a late email; CheckSentAsItStands and TellManager |
| `first-week-refusal` | How does the onboarding end when the buddy meeting, the survey or the follow-up is turned down? | People Ops is asked to settle it. The text cancels only if "the offer is withdrawn at any point before day one", and counts the onboarding complete only when "the survey is in and, if needed, the follow-up is held", so a refusal in the first week should be neither cancelled nor silently completed. | assume | SettleRefusal and ResumePart, reached from MeetNewHire and AnswerSurvey; SettleFollowUp, reached from HoldFollowUp; the end notCompleted |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- The buddy, the new hire and the manager are addressed as roles, not as the persons the request names: A form goes to a role; its message names the person it is for. (source: "the buddy (named by the manager in the request)")
- That an assigned buddy is from the team is asked of People Ops, not checked: The run has no list of the team's members. (source: "People Ops assigns one from the team")
- IT's retry opens one day after the manager chose to wait, on a Saturday too; IT answers it on the next working day: No rule can read the clock, so a wait started on a given weekday cannot skip the weekend; the form stays open until IT is back. (source: "waiting means IT tries again the next working day")
- The end of the working day, for an email written after its sending day came, is eight hours after each review opens: No rule can read the clock, so the hour a working day ends cannot be computed from the moment the email is written. (source: "The welcome email goes out three working days before the start date")
- Onboarding: a cancel turned down in PrepareTeams, ReviewLateEmail is not offered again there: to offer it anew the step would start over: its children stopped, its timer from the beginning; the next step that waits offers it

## Assumptions and ambiguities

- Working days are Monday to Friday, in UTC; public holidays are not counted out: The source names no calendar. (source: "three working days before the start date")
- The end of the week is 16:00 UTC on the Friday of the week the new hire starts: The source gives no day or hour. (source: "At the end of the week")
- The escalation is the form opening for the Head of People when the limit passes; People Ops does nothing by hand: The source gives the rule, and no judgment to People Ops. (source: "People Ops escalates to the Head of People")
- A moved start date is later than the one it replaces: It is moved because a team needs more time. (source: "moves the start date")
- The signed contract file may be attached to the onboarding request: The source says it may be attached, not to what. (source: "if it is not attached")
- People Ops assigns a missing buddy before day one, once the welcome email is sent: The buddy meets the new hire on day one, so must be known by then. (source: "If no buddy was named, People Ops assigns one from the team")
- People Ops settles a refusal by having the part taken up again or by closing the onboarding as not complete: The owner says it is neither cancelled nor silently completed, and names no other result. (source: "the onboarding is complete when the survey is in and, if needed, the follow-up is held")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 3237 lines of JSON; 2 process(es), 45 leaves (0 agent), 53 states with composites;
- library: 58 generated files, 16912 lines; 50 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Onboarding
sequenceDiagram
  participant Onboarding as Onboarding
  actor role_hiring_manager as hiring manager
  actor role_people_ops as people ops
  participant Shared as Run's shared data
  participant TeamPreparation as TeamPreparation
  actor role_it as it
  actor role_facilities as facilities
  actor role_payroll as payroll
  actor role_head_of_people as head of people
  actor role_buddy as buddy
  actor role_new_hire as new hire
  Note over Onboarding: Intake
  Onboarding->>role_hiring_manager: FillRequest: asks fillRequest
  role_hiring_manager-->>Onboarding: answers fillRequest
  Onboarding->>role_people_ops: FillRequest: asks withdrawFillRequest
  role_people_ops-->>Onboarding: answers withdrawFillRequest
  Onboarding->>role_people_ops: ReturnRequest: asks returnRequest
  role_people_ops-->>Onboarding: answers returnRequest
  Onboarding->>role_hiring_manager: CompleteRequest: asks completeRequest
  role_hiring_manager-->>Onboarding: answers completeRequest
  Onboarding->>role_people_ops: CompleteRequest: asks withdrawCompleteRequest
  role_people_ops-->>Onboarding: answers withdrawCompleteRequest
  Note over Onboarding: again: FillRequest —requestedNoContract→ CheckRequest
  Note over Onboarding: again: CompleteRequest —resubmitted→ CheckRequest
  Onboarding->>role_people_ops: PrepareTeams: asks withdrawPrepareTeams
  role_people_ops-->>Onboarding: answers withdrawPrepareTeams
  Shared-->>Onboarding: PrepareTeams reads prep/*.md
  Shared-->>Onboarding: PrepareTeams reads prep/facilities.md
  Shared-->>Onboarding: PrepareTeams reads prep/it-laptop.md
  Shared-->>Onboarding: PrepareTeams reads prep/it.md
  Shared-->>Onboarding: PrepareTeams reads prep/payroll-contract.md
  Shared-->>Onboarding: PrepareTeams reads prep/payroll.md
  loop each item of constants.teams
    Onboarding->>+TeamPreparation: PrepareTeams spawns TeamPreparation (owner, hireName, jobRole, hireTeam, startDate, requestedLaptop, attachedContract, confirmBy)
      Note over TeamPreparation: Laptop
      TeamPreparation->>role_it: OrderLaptop: asks orderLaptop
      role_it-->>TeamPreparation: answers orderLaptop
      TeamPreparation->>role_hiring_manager: ChooseLaptop: asks chooseLaptop
      role_hiring_manager-->>TeamPreparation: answers chooseLaptop
      TeamPreparation->>Shared: RecordLaptop writes prep/*-laptop.md
      Note over TeamPreparation: again: RecordLaptop —laptopRecorded→ OrderLaptop
      Note over TeamPreparation: again: WaitForStock —nextDayCame→ OrderLaptop
      TeamPreparation->>role_facilities: PrepareDesk: asks prepareDesk
      role_facilities-->>TeamPreparation: answers prepareDesk
      Note over TeamPreparation: Contract
      TeamPreparation->>role_payroll: RegisterContract: asks registerContract
      role_payroll-->>TeamPreparation: answers registerContract
      TeamPreparation->>role_people_ops: ProvideContract: asks provideContract
      role_people_ops-->>TeamPreparation: answers provideContract
      TeamPreparation->>Shared: RecordContract writes prep/*-contract.md
      Note over TeamPreparation: again: RecordContract —contractRecorded→ RegisterContract
      TeamPreparation->>Shared: Confirm writes prep/*.md
      Note over TeamPreparation: again: PrepareDesk —deskConfirmed→ Confirm
      Note over TeamPreparation: again: Contract —contractRegistered→ Confirm
    TeamPreparation-->>-Onboarding: turnedDown | unconfirmed | confirmed (PrepareTeams joins)
  end
  Note over Onboarding: WelcomeEmail
  Onboarding->>role_people_ops: WriteEmail: asks writeEmail
  role_people_ops-->>Onboarding: answers writeEmail
  Onboarding->>role_people_ops: WriteLateEmail: asks writeLateEmail
  role_people_ops-->>Onboarding: answers writeLateEmail
  Onboarding->>role_hiring_manager: ReviewEmail: asks reviewEmail
  role_hiring_manager-->>Onboarding: answers reviewEmail
  Onboarding->>role_people_ops: ReviewEmail: asks withdrawReviewEmail
  role_people_ops-->>Onboarding: answers withdrawReviewEmail
  Onboarding->>role_hiring_manager: ReviewLateEmail: asks reviewLateEmail
  role_hiring_manager-->>Onboarding: answers reviewLateEmail
  Onboarding->>role_people_ops: ReviewLateEmail: asks withdrawReviewLateEmail
  role_people_ops-->>Onboarding: answers withdrawReviewLateEmail
  Note over Onboarding: again: WriteLateEmail —writtenLate→ ComposeEmail
  Note over Onboarding: again: ReviewEmail —changesAsked→ WriteEmail
  Note over Onboarding: again: ReviewLateEmail —changesAsked→ WriteLateEmail
  Onboarding->>role_head_of_people: DecideEscalation: asks decideEscalation
  role_head_of_people-->>Onboarding: answers decideEscalation
  Onboarding->>role_people_ops: DecideEscalation: asks withdrawDecideEscalation
  role_people_ops-->>Onboarding: answers withdrawDecideEscalation
  Onboarding->>role_people_ops: WaitToSend: asks withdrawWaitToSend
  role_people_ops-->>Onboarding: answers withdrawWaitToSend
  Onboarding->>role_people_ops: SendEmail: asks sendEmail
  role_people_ops-->>Onboarding: answers sendEmail
  Note over Onboarding: BuddyChoice
  Onboarding->>role_people_ops: WaitDayOne: asks withdrawWaitDayOne
  role_people_ops-->>Onboarding: answers withdrawWaitDayOne
  Onboarding->>role_people_ops: AssignBuddy: asks assignBuddy
  role_people_ops-->>Onboarding: answers assignBuddy
  Note over Onboarding: again: AssignBuddy —buddyAssigned→ WaitDayOne
  Note over Onboarding: FirstWeek
  Onboarding->>role_buddy: MeetNewHire: asks meetNewHire
  role_buddy-->>Onboarding: answers meetNewHire
  Onboarding->>role_people_ops: SettleRefusal: asks settleRefusal
  role_people_ops-->>Onboarding: answers settleRefusal
  Onboarding->>role_new_hire: AnswerSurvey: asks answerSurvey
  role_new_hire-->>Onboarding: answers answerSurvey
  Onboarding->>role_people_ops: HoldFollowUp: asks holdFollowUp
  role_people_ops-->>Onboarding: answers holdFollowUp
  Onboarding->>role_people_ops: SettleFollowUp: asks settleFollowUp
  role_people_ops-->>Onboarding: answers settleFollowUp
  Note over Onboarding: again: AnswerSurvey —surveyRefused→ SettleRefusal
  Note over Onboarding: again: ResumePart —meetingAgain→ MeetNewHire
  Note over Onboarding: again: ResumePart —surveyAgain→ AnswerSurvey
  Note over Onboarding: again: SettleFollowUp —takenUpAgain→ HoldFollowUp
  Note over Onboarding: again: WelcomeEmail —roundsSpent→ WaitToSend
  Note over Onboarding: again: WelcomeEmail —reviewTimeOver→ WaitToSend
  Note over Onboarding: again: DecideEscalation —dateMoved→ PrepareTeams
  Note over Onboarding: again: TellManager —managerTold→ BuddyChoice
```

