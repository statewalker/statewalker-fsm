# RESULT

**Unverified**: 2 process(es) compiled by the D compiler from `model.json` (2660 lines) into 60 files (16892 lines). 52 generated path(s) pass; 2 finding(s) below. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Onboarding, Preparation
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Onboarding 66 pairs, 28 covering routes; Preparation 32 pairs, 18 covering routes; 9 ms)
cases: ok (34 table leaves, 9410 cases, 44 from cases.json; 345 ms)
  paths-needed: 30 crossings, 22 covered, 8 no path checks; keep 1 of 52 paths: check-request-incomplete-complete-with-gap
  NEEDED      Onboarding: parameter owner of Preparation (Prepare → Preparation/Owner, Preparation/Publish): no path checks it where it is used
  NEEDED      Onboarding: parameter laptop of Preparation (Prepare → Preparation/OrderLaptop, Preparation/PickLaptop, Preparation/WaitForStock): no path checks it where it is used
  NEEDED      Onboarding: parameter contract of Preparation (Prepare → Preparation/Contract): no path checks it where it is used
  NEEDED      Onboarding: parameter arrival of Preparation (Prepare → Preparation/OrderLaptop, Preparation/PickLaptop, Preparation/WaitForStock, Preparation/PrepareDesk, Preparation/AskContract, Preparation/RegisterContract): no path checks it where it is used
  NEEDED      Preparation: var confirmation (OrderLaptop, PrepareDesk, RegisterContract → Publish): no path checks it where it is used
  NEEDED      Preparation: var stockNote (OrderLaptop, PickLaptop → OrderLaptop, PickLaptop, WaitForStock): no path checks it where it is used
  NEEDED      Preparation: var model (PickLaptop → OrderLaptop, WaitForStock): no path checks it where it is used
  NEEDED      Preparation: var contractFile (Contract, AskContract → RegisterContract): no path checks it where it is used
  branches: 11 decision branches, 10 taken by a path
  BRANCH      Preparation/Contract:notAttached: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
PASS       assign-buddy-assigned (complete)
PASS       assign-buddy-cancelled (cancelled)
PASS       buddy-no-buddy-complete-with-gap (completeWithGap)
PASS       cancelled (cancelled)
PASS       change-rounds-bound (complete)
PASS       change-rounds-twice (cancelled)
PASS       check-request-incomplete-arm-1 (complete)
PASS       check-request-incomplete-arm-2 (complete)
PASS       check-request-incomplete-arm-3 (complete)
PASS       check-request-incomplete-arm-5 (complete)
PASS       check-request-incomplete-complete-with-gap (completeWithGap)
PASS       complete-request-cancelled (cancelled)
PASS       complete-request-completed-buddy-else (complete)
PASS       complete-request-completed-contract-else (complete)
PASS       complete-request-completed-job-role-else (complete)
PASS       complete-request-completed-laptop-else (complete)
PASS       complete-request-completed-new-hire-else (complete)
PASS       complete-request-completed-start-date-else (complete)
PASS       complete-request-completed-team-else (complete)
PASS       complete-with-gap (completeWithGap)
PASS       complete (complete)
PASS       decide-date-cancelled (cancelled)
PASS       escalate-cancelled (cancelled)
PASS       follow-up-follow-up-rearranged (complete)
PASS       meet-buddy-unavailable (complete)
PASS       preparation-confirmed-2 (complete)
PASS       preparation-confirmed-3 (complete)
PASS       preparation-confirmed-4 (complete)
PASS       preparation-confirmed (complete)
PASS       remind-survey-reminded (complete)
PASS       remind-survey-survey-given-up (completeWithGap)
PASS       request-requested-buddy-else (complete)
PASS       request-requested-buddy-then (complete)
PASS       request-requested-contract-else (complete)
PASS       request-requested-contract-then (complete)
PASS       request-requested-job-role-else (complete)
PASS       request-requested-job-role-then (complete)
PASS       request-requested-laptop-else (complete)
PASS       request-requested-laptop-then (complete)
PASS       request-requested-new-hire-else (complete)
PASS       request-requested-new-hire-then (complete)
PASS       request-requested-start-date-else (complete)
PASS       request-requested-start-date-then (complete)
PASS       request-requested-team-else (complete)
PASS       request-requested-team-then (complete)
PASS       review-cancelled (cancelled)
PASS       revise-cancelled (cancelled)
PASS       send-cancelled (cancelled)
PASS       tell-teams-teams-told (complete)
PASS       wait-day-one-cancelled (cancelled)
PASS       wait-email-day-cancelled (cancelled)
PASS       write-email-cancelled (cancelled)
AMBIGUOUS  preparation-confirmed-3: its checks also pass on preparation-confirmed-2, preparation-confirmed (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  preparation-confirmed-4: its checks also pass on preparation-confirmed-2, preparation-confirmed (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
  unproved  Onboarding: 19 of 66 pair(s) no path's trace takes, each on a covering route: Prepare:childFailed, Welcome/WriteEmail:reask, Escalate:reask, DecideDate:reask, Welcome/Review:reask, WaitEmailDay:emailDayCame, WaitEmailDay:reask, Welcome/Revise:reask, Send:reask, WaitDayOne:dayOneCame, WaitDayOne:reask, AssignBuddy:reask …
  unproved  Preparation: 19 of 32 pair(s) no path's trace takes, each on a covering route: Equipment/OrderLaptop:unconfirmed, Equipment/OrderLaptop:reask, PrepareDesk:declined, PrepareDesk:unconfirmed, PrepareDesk:reask, Registration/Contract:notAttached, Equipment/PickLaptop:declined, Equipment/PickLaptop:unconfirmed, Equipment/PickLaptop:reask, Registration/RegisterContract:declined, Registration/RegisterContract:unconfirmed, Registration/RegisterContract:reask …
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Onboarding/Request: offerWithdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/CompleteRequest: offerWithdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/Escalate: offerWithdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/DecideDate: cancelledByHead → the end cancelled: sent as cancelled
EVENT   Onboarding/WriteEmail: offerWithdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/Review: offerWithdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/Revise: offerWithdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/WaitEmailDay: offerWithdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/Send: offerWithdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/AssignBuddy: offerWithdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/WaitDayOne: offerWithdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/Rating: wellRated → the end complete: sent as complete
EVENT   Onboarding/FollowUp: followUpHeld → the end complete: sent as complete
EVENT   Onboarding/NoteGap: gapNoted → the end completeWithGap: sent as completeWithGap
EVENT   Preparation/OrderLaptop: confirmationDue → the end unconfirmed: sent as unconfirmed
EVENT   Preparation/OrderLaptop: partDeclined → the end declined: sent as declined
EVENT   Preparation/PickLaptop: confirmationDue → the end unconfirmed: sent as unconfirmed
EVENT   Preparation/PickLaptop: partDeclined → the end declined: sent as declined
EVENT   Preparation/WaitForStock: partDeclined → the end declined: sent as declined
EVENT   Preparation/PrepareDesk: confirmationDue → the end unconfirmed: sent as unconfirmed
EVENT   Preparation/PrepareDesk: partDeclined → the end declined: sent as declined
EVENT   Preparation/AskContract: confirmationDue → the end unconfirmed: sent as unconfirmed
EVENT   Preparation/AskContract: partDeclined → the end declined: sent as declined
EVENT   Preparation/RegisterContract: confirmationDue → the end unconfirmed: sent as unconfirmed
EVENT   Preparation/RegisterContract: partDeclined → the end declined: sent as declined
EVENT   Preparation/Publish: published → the end confirmed: sent as confirmed
```

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `complete` | `complete` | the shortest route to the end `complete` |
| `complete-with-gap` | `completeWithGap` | the shortest route to the end `completeWithGap` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `change-rounds-bound` | `complete` | loop `changeRounds` taken 2 time(s), then `roundsSpent` |
| `tell-teams-teams-told` | `complete` | `TellTeams` sends `teamsTold` back to `CheckRequest` twice, the second round with the same answers (speculative) |
| `assign-buddy-assigned` | `complete` | `AssignBuddy` sends `assigned` back to `WaitDayOne` once |
| `meet-buddy-unavailable` | `complete` | `Meet` sends `buddyUnavailable` back to `AssignBuddy` once |
| `remind-survey-reminded` | `complete` | `RemindSurvey` sends `reminded` back to `Survey` twice, the second round with the same answers |
| `follow-up-follow-up-rearranged` | `complete` | `FollowUp` sends `followUpRearranged` back to `FollowUp` twice, the second round with the same answers |
| `complete-request-cancelled` | `cancelled` | `CompleteRequest` sends `cancelled` |
| `escalate-cancelled` | `cancelled` | `Escalate` sends `cancelled` (speculative) |
| `decide-date-cancelled` | `cancelled` | `DecideDate` sends `cancelled` (speculative) |
| `write-email-cancelled` | `cancelled` | `WriteEmail` sends `cancelled` |
| `review-cancelled` | `cancelled` | `Review` sends `cancelled` |
| `revise-cancelled` | `cancelled` | `Revise` sends `cancelled` |
| `wait-email-day-cancelled` | `cancelled` | `WaitEmailDay` sends `cancelled` |
| `send-cancelled` | `cancelled` | `Send` sends `cancelled` |
| `assign-buddy-cancelled` | `cancelled` | `AssignBuddy` sends `cancelled` |
| `wait-day-one-cancelled` | `cancelled` | `WaitDayOne` sends `cancelled` |
| `remind-survey-survey-given-up` | `completeWithGap` | `RemindSurvey` sends `surveyGivenUp` |
| `request-requested-new-hire-then` | `complete` | `Request` sets `newHire` by the then side of `has(answer.newHire)` |
| `request-requested-new-hire-else` | `complete` | `Request` sets `newHire` by the else side of `has(answer.newHire)` |
| `request-requested-job-role-then` | `complete` | `Request` sets `jobRole` by the then side of `has(answer.jobRole)` |
| `request-requested-job-role-else` | `complete` | `Request` sets `jobRole` by the else side of `has(answer.jobRole)` |
| `request-requested-team-then` | `complete` | `Request` sets `team` by the then side of `has(answer.team)` |
| `request-requested-team-else` | `complete` | `Request` sets `team` by the else side of `has(answer.team)` |
| `request-requested-start-date-then` | `complete` | `Request` sets `startDate` by the then side of `has(answer.startDate)` |
| `request-requested-start-date-else` | `complete` | `Request` sets `startDate` by the else side of `has(answer.startDate)` |
| `request-requested-laptop-then` | `complete` | `Request` sets `laptop` by the then side of `has(answer.laptop)` |
| `request-requested-laptop-else` | `complete` | `Request` sets `laptop` by the else side of `has(answer.laptop)` |
| `request-requested-buddy-then` | `complete` | `Request` sets `buddy` by the then side of `has(answer.buddy)` |
| `request-requested-buddy-else` | `complete` | `Request` sets `buddy` by the else side of `has(answer.buddy)` |
| `request-requested-contract-then` | `complete` | `Request` sets `contract` by the then side of `has(answer.contract)` |
| `request-requested-contract-else` | `complete` | `Request` sets `contract` by the else side of `has(answer.contract)` |
| `check-request-incomplete-arm-1` | `complete` | `CheckRequest` sends `incomplete` by the arm 1 of its condition: `vars.newHire == ""` |
| `check-request-incomplete-arm-2` | `complete` | `CheckRequest` sends `incomplete` by the arm 2 of its condition: `vars.jobRole == ""` |
| `check-request-incomplete-arm-3` | `complete` | `CheckRequest` sends `incomplete` by the arm 3 of its condition: `vars.team == ""` |
| `check-request-incomplete-arm-5` | `complete` | `CheckRequest` sends `incomplete` by the arm 5 of its condition: `vars.laptop == ""` |
| `complete-request-completed-new-hire-else` | `complete` | `CompleteRequest` sets `newHire` by the else side of `has(answer.newHire) && trim(answer.newHire) != ""` |
| `complete-request-completed-job-role-else` | `complete` | `CompleteRequest` sets `jobRole` by the else side of `has(answer.jobRole) && trim(answer.jobRole) != ""` |
| `complete-request-completed-team-else` | `complete` | `CompleteRequest` sets `team` by the else side of `has(answer.team) && trim(answer.team) != ""` |
| `complete-request-completed-start-date-else` | `complete` | `CompleteRequest` sets `startDate` by the else side of `has(answer.startDate) && trim(answer.startDate) != ""` |
| `complete-request-completed-laptop-else` | `complete` | `CompleteRequest` sets `laptop` by the else side of `has(answer.laptop) && trim(answer.laptop) != ""` |
| `complete-request-completed-buddy-else` | `complete` | `CompleteRequest` sets `buddy` by the else side of `has(answer.buddy) && trim(answer.buddy) != ""` |
| `complete-request-completed-contract-else` | `complete` | `CompleteRequest` sets `contract` by the else side of `has(answer.contract) && trim(answer.contract) != ""` |
| `change-rounds-twice` | `cancelled` | loop `changeRounds` taken twice, then left before its bound |
| `check-request-incomplete-complete-with-gap` | `completeWithGap` | `CheckRequest` sends `incomplete`, then the end `completeWithGap` |
| `buddy-no-buddy-complete-with-gap` | `completeWithGap` | `Buddy` sends `noBuddy`, then the end `completeWithGap` |
| `preparation-confirmed` | `complete` | in each Preparation, `PickLaptop` sends `otherPicked` back to `OrderLaptop` twice, on the route of `complete` (speculative) |
| `preparation-confirmed-2` | `complete` | in each Preparation, `WaitForStock` sends `stockBack` back to `OrderLaptop` twice, on the route of `complete` (speculative) |
| `preparation-confirmed-3` | `complete` | in each Preparation, `Owner` sends `facilitiesOwns`, on the route of `complete` (speculative) |
| `preparation-confirmed-4` | `complete` | in each Preparation, `Owner` sends `payrollOwns`, on the route of `complete` (speculative) |

Notes:
- no writer of newHire before it is read
- no writer of jobRole before it is read
- no writer of team before it is read
- no writer of startDate before it is read
- no writer of laptop before it is read
- no writer of buddy before it is read
- preparation-confirmed-5: no item's parameters take Preparation that way
- path complete-request-completed dropped: not realizable by the generated data (CheckRequest sends requestComplete, not incomplete)
- Onboarding/Survey: its deadline (72h, then surveyOverdue) is proved by the routes layer only: no generated path waits that long
- Preparation/WaitForStock: its deadline (24h, then nextDayCame) is proved by the routes layer only: no generated path waits that long

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `moved-date-confirmations` | When the Head of People moves the start date, do the teams that had already confirmed confirm again for the new date? | No: only the teams that had not confirmed are asked again. Confirmations already given (laptop and accounts, desk and badge, contract) stand, and those teams are just told the new date. The text says only 'the process continues with the new date', and repeating finished work adds nothing to getting the new hire ready. | assume | Onboarding/Prepare.spawn.skipIf spares the teams that confirmed; Onboarding/TellTeams tells them the new date |
| `offer-withdrawn` | How does a withdrawn offer reach the process before day one? | People Ops reports it, and can do so at any point before day one, whichever step is open. Anyone else who hears of a withdrawal, such as the hiring manager, tells People Ops. The onboarding is then cancelled without further approval: the text says it 'is cancelled if the offer is withdrawn at any point before day one', and gives the Head of People a decision only on the late-confirmation escalation. That People Ops is the reporter follows from its ownership of the process; it is not an explicit rule. | assume | People Ops reports it in Escalate, WriteEmail, Revise, WaitEmailDay, Send, AssignBuddy and WaitDayOne, each to the end cancelled without the Head of People; see departures for the steps other people hold |
| `buddy-unavailable` | What happens when the buddy cannot meet the new hire on day one? | People Ops assigns another buddy from the team and the onboarding carries on. The text already has People Ops assign one when none was named; applying that to an absent buddy is normal practice, not text. An absent buddy never stops an onboarding. | fact | Onboarding/Meet.next.buddyUnavailable goes to AssignBuddy |
| `survey-or-follow-up-refused` | How does the onboarding end when the new hire does not answer the survey, or a needed follow-up is not held? | It should not end on silence: People Ops reminds the new hire, or arranges the follow-up again, and the onboarding stays open, since it 'is complete when the survey is in and, if needed, the follow-up is held'. It is never recorded as cancelled, because the text ties cancellation to an offer withdrawn before day one and this person has already started. If People Ops finally has to give up, it ends complete without it, with a clear note that the survey or follow-up is missing. | assume | Onboarding/RemindSurvey, FollowUp (arrange again) and NoteGap; the end completeWithGap |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- People Ops reports a withdrawn offer in the form they hold (Escalate, WriteEmail, Revise, WaitEmailDay, Send, AssignBuddy, WaitDayOne). While the manager or the Head of People holds the form, that person passes it on by declining or cancelling; while the teams prepare, a decline ends that part and People Ops reports it in Escalate: The model has no event that interrupts a step another role holds, or a running spawn, so it cannot cancel from every open step at once. (source: "The onboarding is cancelled if the offer is withdrawn at any point before day one")
- The generated paths may not check, where they are used, the parameters of Preparation (owner, arrival, laptop, contract) and its cells model, contractFile, confirmation and stockNote: This is a gap in the generated test paths, not in the process: these values mostly appear in form messages, and the model has no field for adding a path. Each has a step that uses it, so none is removed. (source: "each owned by a different team")

## Assumptions and ambiguities

- A rule checks the request and writes the note People Ops returns it with: What is missing can be read from the request itself. (source: "People Ops returns the request with a note saying what is missing")
- Working days are Monday to Friday, public holidays not counted, and dates are read at 00:00 UTC: The source gives no calendar. (source: "five working days before the start date")
- The signed contract may be attached to the onboarding request: The source does not say where it would be attached. (source: "if it is not attached")
- Nearest reading kept for a withdrawn offer: Prepare and the forms of Preparation reach cancelled only through Escalate, where People Ops reports it; Meet, WaitWeekEnd, Survey, RemindSurvey and FollowUp have no route to it: The model cannot interrupt a running spawn. The other five steps come on or after day one, when the source no longer allows the cancellation. (source: "at any point before day one")
- The buddy form is addressed to the role buddy and names the buddy in its message: The model addresses roles, not one particular person; the name tells who acts. (source: "the buddy (named by the manager in the request)")
- The email waits in WaitEmailDay until 00:00 UTC of the day emailDays working days before the start date, then People Ops sends it; Send itself has no timer: The source gives the day and nothing that happens if the email is late. (source: "The welcome email goes out three working days before the start date")
- The survey opens on the last working day of the first week (WaitWeekEnd); after three days without an answer People Ops reminds the new hire: The owner says People Ops reminds on silence; the three days are our choice. (source: "At the end of the week, the new hire answers a short survey")
- IT tries again after 24 hours, counted from the manager choosing to wait, and earlier if the laptop is back: A timer counts hours, not working days: after a Friday the form opens on Saturday and IT answers it on Monday. (source: "waiting means IT tries again the next working day")
- A team or person declining their part of the preparation is treated as a missing confirmation, which People Ops escalates: The source only says what happens when a team has not confirmed. (source: "any of the three teams has not confirmed")
- No generated root path covers a contract that is not attached (preparation-confirmed-5 was dropped): The generated request attaches a contract, so the child never asks for it; the route Contract to AskContract is kept as the source asks. (source: "if it is not attached, Payroll asks People Ops for it")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 2660 lines of JSON; 2 process(es), 34 leaves (0 agent), 39 states with composites;
- library: 60 generated files, 16892 lines; 52 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Onboarding
sequenceDiagram
  participant Onboarding as Onboarding
  actor role_hiring_manager as hiring manager
  participant Shared as Run's shared data
  participant Preparation as Preparation
  actor role_it as it
  actor role_facilities as facilities
  actor role_payroll as payroll
  actor role_people_ops as people ops
  actor role_head_of_people as head of people
  actor role_buddy as buddy
  actor role_new_hire as new hire
  Onboarding->>role_hiring_manager: Request: asks request
  role_hiring_manager-->>Onboarding: answers request
  Onboarding->>role_hiring_manager: CompleteRequest: asks completeRequest
  role_hiring_manager-->>Onboarding: answers completeRequest
  Shared-->>Onboarding: Prepare reads confirmations/*.md
  loop each item of ["IT","Facilities","Payroll"]
    Onboarding->>+Preparation: Prepare spawns Preparation (owner, laptop, contract, confirmBy, arrival)
      Note over Preparation: Equipment
      Preparation->>role_it: OrderLaptop: asks orderLaptop
      role_it-->>Preparation: answers orderLaptop
      Preparation->>role_hiring_manager: PickLaptop: asks pickLaptop
      role_hiring_manager-->>Preparation: answers pickLaptop
      Preparation->>role_it: WaitForStock: asks waitForStock
      role_it-->>Preparation: answers waitForStock
      Note over Preparation: again: PickLaptop —otherPicked→ OrderLaptop
      Note over Preparation: again: WaitForStock —stockBack→ OrderLaptop
      Note over Preparation: again: WaitForStock —nextDayCame→ OrderLaptop
      Preparation->>role_facilities: PrepareDesk: asks prepareDesk
      role_facilities-->>Preparation: answers prepareDesk
      Note over Preparation: Registration
      Preparation->>role_payroll: RegisterContract: asks registerContract
      role_payroll-->>Preparation: answers registerContract
      Preparation->>role_people_ops: AskContract: asks askContract
      role_people_ops-->>Preparation: answers askContract
      Note over Preparation: again: AskContract —contractGiven→ RegisterContract
      Preparation->>Shared: Publish writes confirmations/*.md
      Note over Preparation: again: PrepareDesk —deskConfirmed→ Publish
      Note over Preparation: again: Registration —contractRegistered→ Publish
    Preparation-->>-Onboarding: declined | unconfirmed | confirmed (Prepare joins)
  end
  Note over Onboarding: Welcome
  Onboarding->>role_people_ops: WriteEmail: asks writeEmail
  role_people_ops-->>Onboarding: answers writeEmail
  Shared-->>Onboarding: Compose reads confirmations/Facilities.md
  Onboarding->>role_hiring_manager: Review: asks review
  role_hiring_manager-->>Onboarding: answers review
  Onboarding->>role_people_ops: Revise: asks revise
  role_people_ops-->>Onboarding: answers revise
  Note over Onboarding: again: Revise —revised→ Compose
  Onboarding->>role_people_ops: Escalate: asks escalate
  role_people_ops-->>Onboarding: answers escalate
  Onboarding->>role_people_ops: WaitEmailDay: asks waitEmailDay
  role_people_ops-->>Onboarding: answers waitEmailDay
  Onboarding->>role_head_of_people: DecideDate: asks decideDate
  role_head_of_people-->>Onboarding: answers decideDate
  Onboarding->>role_people_ops: Send: asks send
  role_people_ops-->>Onboarding: answers send
  Shared-->>Onboarding: TellTeams reads confirmations/*.md
  Onboarding->>role_people_ops: WaitDayOne: asks waitDayOne
  role_people_ops-->>Onboarding: answers waitDayOne
  Onboarding->>role_people_ops: AssignBuddy: asks assignBuddy
  role_people_ops-->>Onboarding: answers assignBuddy
  Onboarding->>role_buddy: Meet: asks meet
  role_buddy-->>Onboarding: answers meet
  Onboarding->>role_people_ops: WaitWeekEnd: asks waitWeekEnd
  role_people_ops-->>Onboarding: answers waitWeekEnd
  Onboarding->>role_new_hire: Survey: asks survey
  role_new_hire-->>Onboarding: answers survey
  Onboarding->>role_people_ops: RemindSurvey: asks remindSurvey
  role_people_ops-->>Onboarding: answers remindSurvey
  Onboarding->>role_people_ops: FollowUp: asks followUp
  role_people_ops-->>Onboarding: answers followUp
  Note over Onboarding: again: CompleteRequest —completed→ CheckRequest
  Note over Onboarding: again: WaitEmailDay —emailDayCame→ Send
  Note over Onboarding: again: TellManager —managerTold→ WaitEmailDay
  Note over Onboarding: again: TellTeams —teamsTold→ CheckRequest
  Note over Onboarding: again: WaitDayOne —dayOneCame→ Meet
  Note over Onboarding: again: AssignBuddy —assigned→ WaitDayOne
  Note over Onboarding: again: Meet —buddyUnavailable→ AssignBuddy
  Note over Onboarding: again: WaitWeekEnd —weekEnded→ Survey
  Note over Onboarding: again: Survey —surveyOverdue→ RemindSurvey
  Note over Onboarding: again: RemindSurvey —reminded→ Survey
  Note over Onboarding: again: FollowUp —followUpGivenUp→ NoteGap
```

