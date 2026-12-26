# RESULT

**Unverified**: 2 process(es) compiled by the D compiler from `model.json` (1980 lines) into 29 files (8498 lines). 21 generated path(s) pass; 2 finding(s) below. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Onboarding, Preparation
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Onboarding 47 pairs, 19 covering routes; Preparation 23 pairs, 11 covering routes; 6 ms)
cases: ok (27 table leaves, 13120 cases, 37 from cases.json; 475 ms)
  paths-needed: 26 crossings, 16 covered, 10 no path checks; keep 3 of 21 paths: complete-request-completed, escalate-cancelled, follow-up-follow-up-dropped
  NEEDED      Onboarding: parameter owner of Preparation (Prepare → Preparation/Route, Preparation/Confirm): no path checks it where it is used
  NEEDED      Onboarding: parameter newHire of Preparation (Prepare → Preparation/OrderLaptop, Preparation/PickLaptop, Preparation/PrepareDesk, Preparation/AttachContract, Preparation/RegisterContract): no path checks it where it is used
  NEEDED      Onboarding: parameter jobRole of Preparation (Prepare → Preparation/OrderLaptop, Preparation/PrepareDesk, Preparation/RegisterContract): no path checks it where it is used
  NEEDED      Onboarding: parameter team of Preparation (Prepare → Preparation/OrderLaptop, Preparation/PrepareDesk, Preparation/RegisterContract): no path checks it where it is used
  NEEDED      Onboarding: parameter startDate of Preparation (Prepare → Preparation/OrderLaptop, Preparation/PrepareDesk, Preparation/RegisterContract): no path checks it where it is used
  NEEDED      Onboarding: parameter laptopChoice of Preparation (Prepare → Preparation/Route): no path checks it where it is used
  NEEDED      Onboarding: parameter contractFile of Preparation (Prepare → Preparation/CheckContract): no path checks it where it is used
  NEEDED      Preparation: var laptop (Route, PickLaptop → OrderLaptop, PickLaptop): no path checks it where it is used
  NEEDED      Preparation: var confirmation (OrderLaptop, PrepareDesk, RegisterContract → Confirm): no path checks it where it is used
  NEEDED      Preparation: var contract (CheckContract, AttachContract → RegisterContract): no path checks it where it is used
PASS       assign-buddy-assigned (complete)
PASS       assign-buddy-assignment-dropped (complete)
PASS       assign-buddy-cancelled (cancelled)
PASS       cancelled (cancelled)
PASS       change-rounds-bound (complete)
PASS       complete-request-cancelled (cancelled)
PASS       complete-request-completed (complete)
PASS       complete (complete)
PASS       escalate-cancelled (cancelled)
PASS       follow-up-follow-up-dropped (complete)
PASS       meet-meeting-dropped (complete)
PASS       preparation-confirmed-3 (complete)
PASS       preparation-confirmed-4 (complete)
PASS       preparation-confirmed-5 (complete)
PASS       preparation-confirmed (complete)
PASS       return-request-cancelled (cancelled)
PASS       review-welcome-cancelled (cancelled)
PASS       send-welcome-cancelled (cancelled)
PASS       survey-survey-declined (complete)
PASS       tell-teams-teams-told (complete)
PASS       write-welcome-cancelled (cancelled)
AMBIGUOUS  preparation-confirmed-5: its checks also pass on preparation-confirmed-3, preparation-confirmed-4 (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  preparation-confirmed: its checks also pass on preparation-confirmed-3, preparation-confirmed-4 (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
  unproved  Onboarding: 10 of 47 pair(s) no path's trace takes, each on a covering route: ReturnRequest:reask, Prepare:childFailed, Welcome/WriteWelcome:reask, Escalate:reask, Welcome/ReviewWelcome:reask, SendWelcome:reask, Meet:reask, AssignBuddy:reask, WeekEnd/Survey:reask, WeekEnd/FollowUp:reask
  unproved  Preparation: 10 of 23 pair(s) no path's trace takes, each on a covering route: OrderLaptop:reask, PrepareDesk:unconfirmed, PrepareDesk:reask, CheckContract:attached, PickLaptop:unconfirmed, PickLaptop:reask, RegisterContract:unconfirmed, RegisterContract:reask, AttachContract:unconfirmed, AttachContract:reask
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Onboarding/FillRequest: requestDropped → the end cancelled: sent as cancelled
EVENT   Onboarding/ReturnRequest: offerWithdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/ReturnRequest: returnDropped → the end cancelled: sent as cancelled
EVENT   Onboarding/CompleteRequest: requestDropped → the end cancelled: sent as cancelled
EVENT   Onboarding/WriteWelcome: offerWithdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/WriteWelcome: welcomeDropped → the end cancelled: sent as cancelled
EVENT   Onboarding/ReviewWelcome: reviewDropped → the end cancelled: sent as cancelled
EVENT   Onboarding/SendWelcome: offerWithdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/SendWelcome: sendingDropped → the end cancelled: sent as cancelled
EVENT   Onboarding/AssignBuddy: offerWithdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/CheckRating: goodRating → the end complete: sent as complete
EVENT   Onboarding/FollowUp: followUpHeld → the end complete: sent as complete
EVENT   Preparation/OrderLaptop: notConfirmed → the end unconfirmed: sent as unconfirmed
EVENT   Preparation/OrderLaptop: overdue → the end unconfirmed: sent as unconfirmed
EVENT   Preparation/PickLaptop: notConfirmed → the end unconfirmed: sent as unconfirmed
EVENT   Preparation/PickLaptop: overdue → the end unconfirmed: sent as unconfirmed
EVENT   Preparation/PrepareDesk: notConfirmed → the end unconfirmed: sent as unconfirmed
EVENT   Preparation/PrepareDesk: overdue → the end unconfirmed: sent as unconfirmed
EVENT   Preparation/AttachContract: notConfirmed → the end unconfirmed: sent as unconfirmed
EVENT   Preparation/AttachContract: overdue → the end unconfirmed: sent as unconfirmed
EVENT   Preparation/AttachContract: offerWithdrawn → the end unconfirmed: sent as unconfirmed
EVENT   Preparation/RegisterContract: notConfirmed → the end unconfirmed: sent as unconfirmed
EVENT   Preparation/RegisterContract: overdue → the end unconfirmed: sent as unconfirmed
```

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `complete` | `complete` | the shortest route to the end `complete` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `change-rounds-bound` | `complete` | loop `changeRounds` taken 2 time(s), then `sentAsItStands` |
| `complete-request-completed` | `complete` | `CompleteRequest` sends `completed` back to `CheckRequest` twice, the second round with the same answers |
| `tell-teams-teams-told` | `complete` | `TellTeams` sends `teamsTold` back to `Prepare` twice, the second round with the same answers (speculative) |
| `assign-buddy-assigned` | `complete` | `AssignBuddy` sends `assigned` back to `Meet` once |
| `assign-buddy-assignment-dropped` | `complete` | `AssignBuddy` sends `assignmentDropped` back to `AssignBuddy` twice, the second round with the same answers |
| `follow-up-follow-up-dropped` | `complete` | `FollowUp` sends `followUpDropped` back to `FollowUp` twice, the second round with the same answers |
| `return-request-cancelled` | `cancelled` | `ReturnRequest` sends `cancelled` |
| `complete-request-cancelled` | `cancelled` | `CompleteRequest` sends `cancelled` |
| `escalate-cancelled` | `cancelled` | `Escalate` sends `cancelled` (speculative) |
| `write-welcome-cancelled` | `cancelled` | `WriteWelcome` sends `cancelled` |
| `review-welcome-cancelled` | `cancelled` | `ReviewWelcome` sends `cancelled` |
| `send-welcome-cancelled` | `cancelled` | `SendWelcome` sends `cancelled` |
| `assign-buddy-cancelled` | `cancelled` | `AssignBuddy` sends `cancelled` |
| `meet-meeting-dropped` | `complete` | `Meet` sends `meetingDropped` |
| `survey-survey-declined` | `complete` | `Survey` sends `surveyDeclined` |
| `preparation-confirmed` | `complete` | in each Preparation, `Route` sends `facilitiesPart`, on the route of `complete` (speculative) |
| `preparation-confirmed-3` | `complete` | in each Preparation, `OrderLaptop` sends `outOfStock`, on the route of `complete` (speculative) |
| `preparation-confirmed-4` | `complete` | in each Preparation, `PickLaptop` sends `waitPicked`, on the route of `complete` (speculative) |
| `preparation-confirmed-5` | `complete` | in each Preparation, `CheckContract` sends `notAttached`, on the route of `complete` (speculative) |

Notes:
- preparation-confirmed-2: no item's parameters take Preparation that way

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `offer-withdrawn` | Who records that the offer is withdrawn before day one, and where? | People Ops records it (the Head of People can too when a late team has been escalated to them). This is practice, not text: People Ops owns the process and handles the offer, so a manager or candidate who hears of a withdrawal tells them. The text says "at any point before day one", so People Ops must be able to record it at any such moment, including while waiting on another team or the manager, and not only when a People Ops step happens to be open. | assume | The offerWithdrawn answers on the People Ops forms before day one, Escalate's cancel, and the departure on withdrawals while another person's form is open |
| `moved-date-reconfirm` | When the Head of People moves the start date, do teams that already confirmed have to confirm again? | No, only the teams still missing have to confirm, because the laptop, accounts, badge, desk and contract registration already confirmed are still valid and the text says "the process continues with the new date". As practice, tell all three teams the new date so they can adjust their records (Payroll especially). The five-working-day check, the email send date and the start details in the welcome email all follow the new date. | assume | Prepare's skipIf spares confirmed teams; Escalate sets startDate, which confirmBy, the email and its send day follow; TellTeams writes the new date to the teams |
| `survey-unanswered` | What happens when the new hire declines the survey? | People Ops holds a follow-up conversation, and the onboarding is complete once it is held. The purpose is to find out how the first week went, which a conversation still does. The new hire is already working, so this must never count as cancelled: the text cancels for a withdrawn offer (or by the Head of People's decision before the start). As practice, send a reminder first; the text sets no rule for a declined survey. | assume | Survey: surveyDeclined goes to FollowUp, whose followUpHeld ends complete; no step from day one on ends cancelled by a decline |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- People Ops cannot record a withdrawn offer inside the process while only another team's or the manager's form is open: A form is open to one role, and parallel children are joined only once all have ended, so no standing People Ops form can stop the others. People Ops records it on each of their own forms before day one; at any other moment they have the run itself cancelled from outside the process. (source: "if the offer is withdrawn at any point before day one")
- IT is asked again at once, with the request to try the next working day: A pure wait with no one to answer cannot be expressed. (source: "IT tries again the next working day")
- The send day, day one and the end of the week are said in the form, not waited for: A pure wait cannot be expressed: the person answers when the day has come. (source: "The welcome email goes out three working days before the start date")
- The buddy and the new hire are addressed as roles, with their names in the message: A form addresses a role, not one particular person. (source: "the buddy (named by the manager in the request) meets the new hire")

## Assumptions and ambiguities

- Working days are Monday to Friday in UTC, without public holidays, and the start date is a working day: The source names no calendar. (source: "five working days before the start date")
- After a moved start date, a team still missing starts its part again from the request (laptop choice, attached contract): The source only says the process continues with the new date. (source: "the process continues with the new date")
- Before day one, a team declining its form counts as unconfirmed and any other decline cancels the onboarding; a buddy who declines is replaced, and a follow-up or buddy assignment put off is asked again: The source names cancelled as its only non-success end, and the owner says an onboarding under way after the start never counts as cancelled. (source: "cancels the onboarding")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 1980 lines of JSON; 2 process(es), 27 leaves (0 agent), 31 states with composites;
- library: 29 generated files, 8498 lines; 21 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Onboarding
sequenceDiagram
  participant Onboarding as Onboarding
  actor Person
  participant Shared as Run's shared data
  participant Preparation as Preparation
  Onboarding->>Person: FillRequest: asks fillRequest
  Person-->>Onboarding: answers fillRequest
  Onboarding->>Person: ReturnRequest: asks returnRequest
  Person-->>Onboarding: answers returnRequest
  Shared-->>Onboarding: Prepare reads confirmations/*.md
  loop each item of ["it", "facilities", "payroll"]
    Onboarding->>+Preparation: Prepare spawns Preparation (owner, newHire, jobRole, team, startDate, laptopChoice, contractFile, confirmBy)
      Preparation->>Person: OrderLaptop: asks orderLaptop
      Person-->>Preparation: answers orderLaptop
      Preparation->>Person: PrepareDesk: asks prepareDesk
      Person-->>Preparation: answers prepareDesk
      Preparation->>Shared: Confirm writes confirmations/*.md
      Preparation->>Person: PickLaptop: asks pickLaptop
      Person-->>Preparation: answers pickLaptop
      Preparation->>Person: RegisterContract: asks registerContract
      Person-->>Preparation: answers registerContract
      Preparation->>Person: AttachContract: asks attachContract
      Person-->>Preparation: answers attachContract
      Note over Preparation: again: PrepareDesk —done→ Confirm
      Note over Preparation: again: PickLaptop —otherPicked→ OrderLaptop
      Note over Preparation: again: PickLaptop —waitPicked→ OrderLaptop
      Note over Preparation: again: RegisterContract —done→ Confirm
      Note over Preparation: again: AttachContract —contractGiven→ RegisterContract
    Preparation-->>-Onboarding: unconfirmed | confirmed (Prepare joins)
  end
  Onboarding->>Person: CompleteRequest: asks completeRequest
  Person-->>Onboarding: answers completeRequest
  Note over Onboarding: Welcome
  Onboarding->>Person: WriteWelcome: asks writeWelcome
  Person-->>Onboarding: answers writeWelcome
  Shared-->>Onboarding: ComposeWelcome reads confirmations/facilities.md
  Onboarding->>Person: ReviewWelcome: asks reviewWelcome
  Person-->>Onboarding: answers reviewWelcome
  Note over Onboarding: again: ReviewWelcome —changesAsked→ WriteWelcome
  Shared-->>Onboarding: ListConfirmations reads confirmations/*.md
  Onboarding->>Person: SendWelcome: asks sendWelcome
  Person-->>Onboarding: answers sendWelcome
  Onboarding->>Person: Escalate: asks escalate
  Person-->>Onboarding: answers escalate
  Onboarding->>Person: Meet: asks meet
  Person-->>Onboarding: answers meet
  Onboarding->>Person: AssignBuddy: asks assignBuddy
  Person-->>Onboarding: answers assignBuddy
  Note over Onboarding: WeekEnd
  Onboarding->>Person: Survey: asks survey
  Person-->>Onboarding: answers survey
  Onboarding->>Person: FollowUp: asks followUp
  Person-->>Onboarding: answers followUp
  Note over Onboarding: again: CheckRating —lowRating→ FollowUp
  Note over Onboarding: again: CompleteRequest —completed→ CheckRequest
  Note over Onboarding: again: TellManager —managerTold→ SendWelcome
  Note over Onboarding: again: TellTeams —teamsTold→ Prepare
  Note over Onboarding: again: Meet —meetingDropped→ AssignBuddy
  Note over Onboarding: again: AssignBuddy —assigned→ Meet
```

