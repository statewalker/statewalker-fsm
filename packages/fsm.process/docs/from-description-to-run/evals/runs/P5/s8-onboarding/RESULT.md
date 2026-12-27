# RESULT

**Unverified**: 2 process(es) compiled by the D compiler from `model.json` (2402 lines) into 41 files (10996 lines). 22 generated path(s) pass; 1 finding(s) below. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Onboarding, Preparation
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Onboarding 60 pairs, 23 covering routes; Preparation 33 pairs, 15 covering routes; 8 ms)
cases: ok (33 table leaves, 12886 cases, 40 from cases.json; 463 ms)
  paths-needed: 31 crossings, 21 covered, 10 no path checks; keep 3 of 23 paths: escalate-cancelled, follow-up-item-open, real-completed
  NEEDED      Onboarding: parameter owner of Preparation (Prepare → Preparation/RouteTeam, Preparation/HandBack): no path checks it where it is used
  NEEDED      Onboarding: parameter newHire of Preparation (Prepare → Preparation/OrderLaptop, Preparation/ChooseLaptop, Preparation/CreateAccounts, Preparation/ConfirmLaptop, Preparation/PrepareDesk, Preparation/SupplyContract, Preparation/RegisterContract): no path checks it where it is used
  NEEDED      Onboarding: parameter jobRole of Preparation (Prepare → Preparation/OrderLaptop, Preparation/CreateAccounts, Preparation/PrepareDesk, Preparation/RegisterContract): no path checks it where it is used
  NEEDED      Onboarding: parameter team of Preparation (Prepare → Preparation/OrderLaptop, Preparation/CreateAccounts, Preparation/PrepareDesk, Preparation/RegisterContract): no path checks it where it is used
  NEEDED      Onboarding: parameter startDate of Preparation (Prepare → Preparation/OrderLaptop, Preparation/ChooseLaptop, Preparation/CreateAccounts, Preparation/ConfirmLaptop, Preparation/PrepareDesk, Preparation/SupplyContract, Preparation/RegisterContract): no path checks it where it is used
  NEEDED      Onboarding: parameter laptop of Preparation (Prepare → Preparation/RouteTeam): no path checks it where it is used
  NEEDED      Onboarding: parameter contractFile of Preparation (Prepare → Preparation/CheckContract): no path checks it where it is used
  NEEDED      Preparation: var laptopModel (RouteTeam, ChooseLaptop → OrderLaptop, ChooseLaptop, ConfirmLaptop): no path checks it where it is used
  NEEDED      Preparation: var confirmation (ConfirmLaptop, PrepareDesk, RegisterContract → HandBack): no path checks it where it is used
  NEEDED      Preparation: var contract (CheckContract, SupplyContract → RegisterContract): no path checks it where it is used
  branches: 11 decision branches, 9 taken by a path
  BRANCH      Onboarding/CheckRequest:incomplete: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Preparation/CheckContract:notAttached: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
PASS       assign-buddy-assigned (completed)
PASS       cancelled (cancelled)
PASS       change-rounds-bound (completed)
PASS       check-failed (checkFailed)
PASS       closed-incomplete (closedIncomplete)
PASS       completed (completed)
PASS       confirm-day-one-cancelled (cancelled)
PASS       confirm-offer-cancelled (cancelled)
PASS       escalate-cancelled (cancelled)
PASS       failed (failed)
PASS       follow-up-item-open (completed)
PASS       plan-dates-revised (completed)
PASS       preparation-confirmed-2 (completed)
PASS       preparation-confirmed-3 (completed)
PASS       preparation-confirmed-4 (completed)
PASS       preparation-confirmed (completed)
PASS       prepare-email-cancelled (cancelled)
PASS       review-email-cancelled (cancelled)
PASS       send-email-cancelled (cancelled)
PASS       settle-item-buddy-replaced (completed)
PASS       tell-new-date-cancelled (cancelled)
PASS       tell-new-date-teams-told (completed)
AMBIGUOUS  preparation-confirmed-2: its checks also pass on preparation-confirmed-3, preparation-confirmed-4 (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
  unproved  Onboarding: 18 of 60 pair(s) no path's trace takes, each on a covering route: CheckRequest:incomplete, Prepare:childFailed, WelcomeEmail/PrepareEmail:reask, Escalate:reask, WelcomeEmail/ReviewEmail:reask, TellCancellation:reask, TellNewDate:reask, WelcomeEmail/ConfirmOffer:reask, WelcomeEmail/SendEmail:reask, ConfirmDayOne:reask, MeetNewHire:reask, AssignBuddy:itemOpen …
  unproved  Preparation: 18 of 33 pair(s) no path's trace takes, each on a covering route: OrderLaptop:reask, PrepareDesk:notConfirmed, PrepareDesk:reask, CheckContract:notAttached, CreateAccounts:notConfirmed, CreateAccounts:reask, ChooseLaptop:notConfirmed, ChooseLaptop:reask, RegisterContract:notConfirmed, RegisterContract:reask, SupplyContract:contractSupplied, SupplyContract:notConfirmed …
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
ok
```

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `completed` | `completed` | the shortest route to the end `completed` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `closed-incomplete` | `closedIncomplete` | the shortest route to the end `closedIncomplete` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `change-rounds-bound` | `completed` | loop `changeRounds` taken 2 time(s), then `roundsSpent` |
| `escalate-cancelled` | `cancelled` | `Escalate` sends `cancelled` back to `WriteCancellation` once (speculative) |
| `tell-new-date-teams-told` | `completed` | `TellNewDate` sends `teamsTold` back to `PlanDates` twice, the second round with the same answers (speculative) |
| `tell-new-date-cancelled` | `cancelled` | `TellNewDate` sends `cancelled` back to `WriteCancellation` once (speculative) |
| `review-email-cancelled` | `cancelled` | `ReviewEmail` sends `cancelled` back to `WriteCancellation` once |
| `confirm-offer-cancelled` | `cancelled` | `ConfirmOffer` sends `cancelled` back to `WriteCancellation` once |
| `send-email-cancelled` | `cancelled` | `SendEmail` sends `cancelled` back to `WriteCancellation` once |
| `confirm-day-one-cancelled` | `cancelled` | `ConfirmDayOne` sends `cancelled` back to `WriteCancellation` once |
| `assign-buddy-assigned` | `completed` | `AssignBuddy` sends `assigned` back to `MeetNewHire` once |
| `follow-up-item-open` | `completed` | `FollowUp` sends `itemOpen` back to `SettleItem` once |
| `settle-item-buddy-replaced` | `completed` | `SettleItem` sends `buddyReplaced` back to `CheckBuddy` once |
| `plan-dates-revised` | `completed` | `PlanDates`'s check sends a malformed answer back once |
| `prepare-email-cancelled` | `cancelled` | `PrepareEmail` sends `cancelled` |
| `preparation-confirmed` | `completed` | in each Preparation, `RouteTeam` sends `itOwns`, on the route of `completed` (speculative) |
| `preparation-confirmed-2` | `completed` | in each Preparation, `RouteTeam` sends `payrollOwns`, on the route of `completed` (speculative) |
| `preparation-confirmed-3` | `completed` | in each Preparation, `OrderLaptop` sends `outOfStock`, on the route of `completed` (speculative) |
| `preparation-confirmed-4` | `completed` | in each Preparation, `ChooseLaptop` sends `waitChosen`, on the route of `completed` (speculative) |

Notes:
- prepare-child-failed: Preparation has no agent on its route to fail
- preparation-confirmed-5: no item's parameters take Preparation that way
- path check-request-incomplete dropped: not realizable by the generated data (CheckRequest sends complete, not incomplete)
- path settle-item-survey-chased dropped: not realizable by the generated data (SettleItem sends buddyReplaced, not surveyChased)
- path assign-buddy-item-open dropped: not realizable by the generated data (SettleItem sends buddyReplaced, not followUpArranged)
- path survey-item-open dropped: not realizable by the generated data (SettleItem sends surveyChased, not followUpArranged)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `offer-withdrawn` | Who reports that the offer is withdrawn, and how does it stop the onboarding while a team or the manager is still working? | Ideally, People Ops (the process owner, told of the withdrawal by the hiring manager or whoever handles the offer) can cancel at any time before day one. Cancelling stops all open tasks, and IT, Facilities, Payroll and the manager are told so they can undo what they have done. The text says 'cancelled if the offer is withdrawn at any point before day one', but does not say who reports it. If only the two listed options are possible, take the second: People Ops confirms the offer still stands before the welcome email and on day one. It ensures a withdrawn hire is never welcomed, whereas the first option depends on someone happening to hold a form, or on an escalation that may never occur. | assume | Second option: steps ConfirmOffer (before SendEmail) and ConfirmDayOne; WriteCancellation and TellCancellation tell the teams and the manager; departure on cancelling at any moment |
| `moved-date-redo` | When the Head of People moves the start date, do the teams that already confirmed have to confirm again for the new date? | No. Only the teams that had not confirmed go on. The text says 'the process continues with the new date', not that it restarts, and an asset tag, desk number or registered contract normally stays valid. As a matter of practice rather than text, tell the teams that already confirmed the new date (Payroll in particular may need to amend it), without requiring a new confirmation. The welcome email and later timing use the new date. | fact | Prepare's skipIf spares the confirmed teams; step TellNewDate tells them the new date; PlanDates recomputes the timing |
| `late-request` | What happens when the request comes in with a start date less than five working days away? | Escalate to the Head of People at once. The text's condition, 'If any of the three teams has not confirmed five working days before the start date', is already met when the request arrives, and no shorter deadline is provided for. The Head of People then moves the date or cancels, as the text says. | fact | PlanDates returns a past confirmBy as computed, so the children end notConfirmed at once and Prepare's teamMissing leads to Escalate |
| `first-week-refusal` | How does the onboarding end when the buddy does not meet the new hire, the new hire does not answer the survey, or the follow-up is not held? | It goes to People Ops, who settles it: chases the survey, arranges the follow-up, or assigns another buddy. The onboarding stays open until 'the survey is in and, if needed, the follow-up is held'. It should not end as cancelled, because the text provides cancellation only for a withdrawn offer (before day one) and for the Head of People's decision at escalation. If an item truly cannot be obtained, such as a survey never answered after reminders, I would accept People Ops closing it with a note saying what is missing, recorded as not completed in full rather than cancelled. | assume | AssignBuddy, MeetNewHire, Survey and FollowUp send itemOpen to step SettleItem (People Ops); end closedIncomplete with closingNote |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- The waits for the email's date, day one and the end of the week are told to the person in the form's message, not enforced: The model has no pure wait with no one to answer. (source: "The welcome email goes out three working days before the start date.")
- A withdrawn offer does not stop the run at any moment: People Ops confirms the offer before the welcome email and on day one, and can also cancel by declining its forms before day one: The model has no event that stops every step and every running child at once; the owner accepts the two fixed points. (source: "The onboarding is cancelled if the offer is withdrawn at any point before day one.")
- The manager is told the email went as it stands by People Ops, as part of the sending step: Telling needs no answer, and People Ops, a person, does it; a form for the manager would hold up the run. (source: "sends it as it stands and tells the manager")
- The buddy is addressed as a role; the name is shown in the message: The model can only address a role, not the one person named. (source: "the buddy (named by the manager in the request)")
- [Preparation] The wait until the next working day is told to IT in the reopened order form, not enforced: The model has no pure wait with no one to answer; the form stays open until IT tries again, or confirmBy passes. (source: "waiting means IT tries again the next working day")
- [Preparation] RouteTeam and ChooseLaptop guard laptop and laptopModel against being absent, with a value no run reaches: The rules check tries them absent; laptop is a required parameter the root always binds from a checked request, and RouteTeam sets laptopModel before ChooseLaptop. (source: "laptop choice (Mac or Linux)")

## Assumptions and ambiguities

- A decision checks the request's required items and writes the note, in People Ops' name: Whether an item is missing is a fact of the data; no judgement of a person is needed. (source: "People Ops returns the request with a note saying what is missing")
- Working days are Monday to Friday, without public holidays, and the teams' deadline is 09:00 UTC of the day: The source gives neither a calendar nor an hour. (source: "five working days before the start date")
- The request also has optional fields for the buddy and the signed contract file: The source says the buddy is named in the request, and that the contract may be attached or not. (source: "if it is not attached, Payroll asks People Ops for it")
- A team that has to start again after a moved date starts from the original request (laptop choice, attached contract): A team hands back only its confirmation. (source: "the process continues with the new date")
- The manager giving up the request or the email review, or People Ops declining a form before day one, cancels the onboarding: It is the nearest end the source names; past the request, the teams and the manager are told. (source: "The onboarding is cancelled if the offer is withdrawn at any point before day one.")
- [Preparation] IT orders the laptop first, then creates the accounts, then confirms, in three forms: The source lists them in this order; the asset tag confirms the whole of IT's work. (source: "**IT** orders the laptop and creates the accounts")
- [Preparation] If the other model is out of stock too, the manager is asked again, with no bound but confirmBy: The source gives no bound; the confirmation deadline ends the loop. (source: "IT asks the manager to pick the other model or to wait")
- [Preparation] Payroll confirms with a registration note or reference: The source does not say with what Payroll confirms; the contract asks for this value. (source: "**Payroll** registers the contract")
- [Preparation] A decision finds the contract file missing and asks People Ops in Payroll's name: Whether the file is attached is a fact of the data. (source: "if it is not attached, Payroll asks People Ops for it")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Onboarding/PlanDates` | scheduler | small | low | `planned` |
| `Preparation/PlanRetry` | scheduler | small | low | `retryPlanned` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 2402 lines of JSON; 2 process(es), 33 leaves (2 agent), 36 states with composites;
- library: 41 generated files, 10996 lines; 22 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Onboarding
sequenceDiagram
  participant Onboarding as Onboarding
  actor role_hiring_manager as hiring manager
  participant Onboarding_agent as Onboarding agent
  participant Shared as Run's shared data
  participant Preparation as Preparation
  actor role_it as it
  actor role_facilities as facilities
  actor role_payroll as payroll
  actor role_people_ops as people ops
  participant Preparation_agent as Preparation agent
  actor role_head_of_people as head of people
  actor role_buddy as buddy
  actor role_new_hire as new hire
  Onboarding->>role_hiring_manager: FillRequest: asks fillRequest
  role_hiring_manager-->>Onboarding: answers fillRequest
  Onboarding->>Onboarding_agent: PlanDates (emailDays, escalationDays, startDate)
  Onboarding_agent-->>Onboarding: PlanDates_rounds, confirmBy, emailDate
  Shared-->>Onboarding: Prepare reads confirmations/*.md
  loop each item of ["it", "facilities", "payroll"]
    Onboarding->>+Preparation: Prepare spawns Preparation (owner, newHire, jobRole, team, startDate, laptop, contractFile, confirmBy)
      Preparation->>role_it: OrderLaptop: asks orderLaptop
      role_it-->>Preparation: answers orderLaptop
      Preparation->>role_facilities: PrepareDesk: asks prepareDesk
      role_facilities-->>Preparation: answers prepareDesk
      Preparation->>role_it: CreateAccounts: asks createAccounts
      role_it-->>Preparation: answers createAccounts
      Preparation->>role_hiring_manager: ChooseLaptop: asks chooseLaptop
      role_hiring_manager-->>Preparation: answers chooseLaptop
      Preparation->>Shared: HandBack writes confirmations/*.md
      Preparation->>role_payroll: RegisterContract: asks registerContract
      role_payroll-->>Preparation: answers registerContract
      Preparation->>role_people_ops: SupplyContract: asks supplyContract
      role_people_ops-->>Preparation: answers supplyContract
      Preparation->>role_it: ConfirmLaptop: asks confirmLaptop
      role_it-->>Preparation: answers confirmLaptop
      Preparation->>Preparation_agent: PlanRetry
      Preparation_agent-->>Preparation: PlanRetry_rounds, retryDate
      Note over Preparation: again: ChooseLaptop —otherPicked→ OrderLaptop
      Note over Preparation: again: RegisterContract —teamConfirmed→ HandBack
      Note over Preparation: again: SupplyContract —contractSupplied→ RegisterContract
      Note over Preparation: again: ConfirmLaptop —teamConfirmed→ HandBack
      Note over Preparation: again: PlanRetry —retryPlanned→ OrderLaptop
    Preparation-->>-Onboarding: notConfirmed | checkFailed | failed | confirmed (Prepare joins)
  end
  Note over Onboarding: WelcomeEmail
  Onboarding->>role_people_ops: PrepareEmail: asks prepareEmail
  role_people_ops-->>Onboarding: answers prepareEmail
  Shared-->>Onboarding: ComposeEmail reads confirmations/facilities.md
  Onboarding->>role_hiring_manager: ReviewEmail: asks reviewEmail
  role_hiring_manager-->>Onboarding: answers reviewEmail
  Onboarding->>role_people_ops: ConfirmOffer: asks confirmOffer
  role_people_ops-->>Onboarding: answers confirmOffer
  Onboarding->>role_people_ops: SendEmail: asks sendEmail
  role_people_ops-->>Onboarding: answers sendEmail
  Note over Onboarding: again: ReviewEmail —roundsSpent→ ConfirmOffer
  Note over Onboarding: again: ReviewEmail —changesAsked→ PrepareEmail
  Shared-->>Onboarding: WriteEscalation reads confirmations/*.md
  Shared-->>Onboarding: WriteCancellation reads confirmations/*.md
  Onboarding->>role_people_ops: ConfirmDayOne: asks confirmDayOne
  role_people_ops-->>Onboarding: answers confirmDayOne
  Onboarding->>role_head_of_people: Escalate: asks escalate
  role_head_of_people-->>Onboarding: answers escalate
  Onboarding->>role_people_ops: TellCancellation: asks tellCancellation
  role_people_ops-->>Onboarding: answers tellCancellation
  Onboarding->>role_people_ops: TellNewDate: asks tellNewDate
  role_people_ops-->>Onboarding: answers tellNewDate
  Onboarding->>role_buddy: MeetNewHire: asks meetNewHire
  role_buddy-->>Onboarding: answers meetNewHire
  Onboarding->>role_people_ops: AssignBuddy: asks assignBuddy
  role_people_ops-->>Onboarding: answers assignBuddy
  Onboarding->>role_new_hire: Survey: asks survey
  role_new_hire-->>Onboarding: answers survey
  Onboarding->>role_people_ops: SettleItem: asks settleItem
  role_people_ops-->>Onboarding: answers settleItem
  Onboarding->>role_people_ops: FollowUp: asks followUp
  role_people_ops-->>Onboarding: answers followUp
  Note over Onboarding: again: CheckRequest —incomplete→ FillRequest
  Note over Onboarding: again: ConfirmDayOne —cancelled→ WriteCancellation
  Note over Onboarding: again: Escalate —cancelled→ WriteCancellation
  Note over Onboarding: again: TellNewDate —teamsTold→ PlanDates
  Note over Onboarding: again: TellNewDate —cancelled→ WriteCancellation
  Note over Onboarding: again: AssignBuddy —assigned→ MeetNewHire
  Note over Onboarding: again: AssignBuddy —itemOpen→ SettleItem
  Note over Onboarding: again: Survey —itemOpen→ SettleItem
  Note over Onboarding: again: SettleItem —surveyChased→ Survey
  Note over Onboarding: again: SettleItem —buddyReplaced→ CheckBuddy
  Note over Onboarding: again: CheckRating —low→ FollowUp
  Note over Onboarding: again: FollowUp —itemOpen→ SettleItem
```

