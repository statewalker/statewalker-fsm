# RESULT

**Unverified**: 2 process(es) compiled by the D compiler from `model.json` (2367 lines) into 54 files (13088 lines). 46 generated path(s) pass; 2 finding(s) below. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Onboarding, Preparation
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Onboarding 56 pairs, 23 covering routes; Preparation 28 pairs, 16 covering routes; 7 ms)
cases: ok (30 table leaves, 9941 cases, 40 from cases.json; 349 ms)
  paths-needed: 28 crossings, 17 covered, 11 no path checks; keep 2 of 46 paths: change-rounds-bound, why-missing-withdrawal-told
  NEEDED      Onboarding: parameter owner of Preparation (Prepare → Preparation/Owner, Preparation/Publish): no path checks it where it is used
  NEEDED      Onboarding: parameter newHire of Preparation (Prepare → Preparation/OrderLaptop, Preparation/PickLaptop, Preparation/PrepareDesk, Preparation/AskContract, Preparation/RegisterContract): no path checks it where it is used
  NEEDED      Onboarding: parameter jobRole of Preparation (Prepare → Preparation/OrderLaptop): no path checks it where it is used
  NEEDED      Onboarding: parameter team of Preparation (Prepare → Preparation/OrderLaptop, Preparation/PrepareDesk): no path checks it where it is used
  NEEDED      Onboarding: parameter startDate of Preparation (Prepare → Preparation/OrderLaptop, Preparation/PrepareDesk, Preparation/RegisterContract): no path checks it where it is used
  NEEDED      Onboarding: parameter laptop of Preparation (Prepare → Preparation/OrderLaptop, Preparation/PickLaptop): no path checks it where it is used
  NEEDED      Onboarding: parameter contract of Preparation (Prepare → Preparation/Contract, Preparation/RegisterContract): no path checks it where it is used
  NEEDED      Preparation: var confirmation (OrderLaptop, PrepareDesk, RegisterContract → Publish): no path checks it where it is used
  NEEDED      Preparation: var model (PickLaptop → OrderLaptop): no path checks it where it is used
  NEEDED      Preparation: var stockNote (PickLaptop → OrderLaptop): no path checks it where it is used
  NEEDED      Preparation: var contractFile (AskContract → RegisterContract): no path checks it where it is used
  branches: 13 decision branches, 11 taken by a path
  BRANCH      Onboarding/WhyMissing:late: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Preparation/Contract:notAttached: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
PASS       assign-buddy-assigned (complete)
PASS       assign-buddy-cancelled (cancelled)
PASS       cancelled (cancelled)
PASS       change-rounds-bound (complete)
PASS       change-rounds-twice (cancelled)
PASS       check-request-incomplete-arm-1 (complete)
PASS       check-request-incomplete-arm-2 (complete)
PASS       check-request-incomplete-arm-3 (complete)
PASS       complete-request-completed-buddy-else (complete)
PASS       complete-request-completed-contract-else (complete)
PASS       complete-request-completed-job-role-else (complete)
PASS       complete-request-completed-laptop-else (complete)
PASS       complete-request-completed-new-hire-else (complete)
PASS       complete-request-completed-start-date-else (complete)
PASS       complete-request-completed-team-else (complete)
PASS       complete-request-withdrawal-heard (cancelled)
PASS       complete (complete)
PASS       follow-up-follow-up-arranged (complete)
PASS       preparation-confirmed-2 (complete)
PASS       preparation-confirmed-3 (complete)
PASS       preparation-confirmed-4 (complete)
PASS       preparation-confirmed (complete)
PASS       remind-complete (complete)
PASS       remind-reminded (complete)
PASS       replace-buddy-assigned (complete)
PASS       replace-buddy-cancelled (cancelled)
PASS       replace-buddy-no-other-buddy (complete)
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
PASS       review-withdrawal-heard (cancelled)
PASS       revise-cancelled (cancelled)
PASS       send-cancelled (cancelled)
PASS       why-missing-withdrawal-told (cancelled)
PASS       write-email-cancelled (cancelled)
AMBIGUOUS  preparation-confirmed-3: its checks also pass on preparation-confirmed-2, preparation-confirmed (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  preparation-confirmed-4: its checks also pass on preparation-confirmed-2, preparation-confirmed (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
  unproved  Onboarding: 17 of 56 pair(s) no path's trace takes, each on a covering route: Withdrawal:reask, Prepare:childFailed, Welcome/WriteEmail:reask, WhyMissing:late, Escalate:moved, Escalate:cancelled, Escalate:reask, Welcome/Review:reask, TellTeams:teamsTold, Send:reask, Welcome/Revise:reask, Meet:reask …
  unproved  Preparation: 16 of 28 pair(s) no path's trace takes, each on a covering route: OrderLaptop:unconfirmed, OrderLaptop:reask, PrepareDesk:withdrawn, PrepareDesk:unconfirmed, PrepareDesk:reask, Contract:notAttached, PickLaptop:withdrawn, PickLaptop:unconfirmed, PickLaptop:reask, RegisterContract:withdrawn, RegisterContract:unconfirmed, RegisterContract:reask …
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Onboarding/Withdrawal: offerWithdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/Escalate: cancelledByHead → the end cancelled: sent as cancelled
EVENT   Onboarding/WriteEmail: offerWithdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/Revise: offerWithdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/Send: offerWithdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/AssignBuddy: offerWithdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/ReplaceBuddy: offerWithdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/Remind: surveyGivenUp → the end complete: sent as complete
EVENT   Onboarding/Rating: wellRated → the end complete: sent as complete
EVENT   Onboarding/FollowUp: followUpHeld → the end complete: sent as complete
EVENT   Onboarding/FollowUp: followUpGivenUp → the end complete: sent as complete
EVENT   Preparation/OrderLaptop: confirmationDue → the end unconfirmed: sent as unconfirmed
EVENT   Preparation/OrderLaptop: withdrawalTold → the end withdrawn: sent as withdrawn
EVENT   Preparation/PickLaptop: confirmationDue → the end unconfirmed: sent as unconfirmed
EVENT   Preparation/PickLaptop: withdrawalTold → the end withdrawn: sent as withdrawn
EVENT   Preparation/PrepareDesk: confirmationDue → the end unconfirmed: sent as unconfirmed
EVENT   Preparation/PrepareDesk: withdrawalTold → the end withdrawn: sent as withdrawn
EVENT   Preparation/AskContract: confirmationDue → the end unconfirmed: sent as unconfirmed
EVENT   Preparation/AskContract: withdrawalTold → the end withdrawn: sent as withdrawn
EVENT   Preparation/RegisterContract: confirmationDue → the end unconfirmed: sent as unconfirmed
EVENT   Preparation/RegisterContract: withdrawalTold → the end withdrawn: sent as withdrawn
EVENT   Preparation/Publish: published → the end confirmed: sent as confirmed
```

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `complete` | `complete` | the shortest route to the end `complete` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `change-rounds-bound` | `complete` | loop `changeRounds` taken 2 time(s), then `roundsSpent` |
| `complete-request-withdrawal-heard` | `cancelled` | `CompleteRequest` sends `withdrawalHeard` back to `Withdrawal` once |
| `why-missing-withdrawal-told` | `cancelled` | `WhyMissing` sends `withdrawalTold` back to `Withdrawal` once (speculative) |
| `review-withdrawal-heard` | `cancelled` | `Review` sends `withdrawalHeard` back to `Withdrawal` once |
| `assign-buddy-assigned` | `complete` | `AssignBuddy` sends `assigned` back to `Meet` once |
| `replace-buddy-assigned` | `complete` | `ReplaceBuddy` sends `assigned` back to `Meet` twice, the second round with the same answers |
| `replace-buddy-no-other-buddy` | `complete` | `ReplaceBuddy` sends `noOtherBuddy` back to `Survey` once |
| `remind-reminded` | `complete` | `Remind` sends `reminded` back to `Survey` twice, the second round with the same answers |
| `follow-up-follow-up-arranged` | `complete` | `FollowUp` sends `followUpArranged` back to `FollowUp` twice, the second round with the same answers |
| `write-email-cancelled` | `cancelled` | `WriteEmail` sends `cancelled` |
| `revise-cancelled` | `cancelled` | `Revise` sends `cancelled` |
| `send-cancelled` | `cancelled` | `Send` sends `cancelled` |
| `assign-buddy-cancelled` | `cancelled` | `AssignBuddy` sends `cancelled` |
| `replace-buddy-cancelled` | `cancelled` | `ReplaceBuddy` sends `cancelled` |
| `remind-complete` | `complete` | `Remind` sends `complete` |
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
| `complete-request-completed-new-hire-else` | `complete` | `CompleteRequest` sets `newHire` by the else side of `has(answer.newHire) && trim(answer.newHire) != ""` |
| `complete-request-completed-job-role-else` | `complete` | `CompleteRequest` sets `jobRole` by the else side of `has(answer.jobRole) && trim(answer.jobRole) != ""` |
| `complete-request-completed-team-else` | `complete` | `CompleteRequest` sets `team` by the else side of `has(answer.team) && trim(answer.team) != ""` |
| `complete-request-completed-start-date-else` | `complete` | `CompleteRequest` sets `startDate` by the else side of `has(answer.startDate) && trim(answer.startDate) != ""` |
| `complete-request-completed-laptop-else` | `complete` | `CompleteRequest` sets `laptop` by the else side of `has(answer.laptop) && trim(answer.laptop) != ""` |
| `complete-request-completed-buddy-else` | `complete` | `CompleteRequest` sets `buddy` by the else side of `has(answer.buddy) && trim(answer.buddy) != ""` |
| `complete-request-completed-contract-else` | `complete` | `CompleteRequest` sets `contract` by the else side of `has(answer.contract) && trim(answer.contract) != ""` |
| `change-rounds-twice` | `cancelled` | loop `changeRounds` taken twice, then left before its bound |
| `preparation-confirmed` | `complete` | in each Preparation, `PickLaptop` sends `otherPicked` back to `OrderLaptop` twice, on the route of `complete` (speculative) |
| `preparation-confirmed-2` | `complete` | in each Preparation, `PickLaptop` sends `waitChosen` back to `OrderLaptop` twice, on the route of `complete` (speculative) |
| `preparation-confirmed-3` | `complete` | in each Preparation, `Owner` sends `facilitiesOwns`, on the route of `complete` (speculative) |
| `preparation-confirmed-4` | `complete` | in each Preparation, `Owner` sends `payrollOwns`, on the route of `complete` (speculative) |

Notes:
- no writer of laptop before it is read
- no writer of newHire before it is read
- no writer of jobRole before it is read
- no writer of team before it is read
- no writer of startDate before it is read
- no writer of buddy before it is read
- no writer of toldWithdrawn before it is read
- preparation-confirmed-5: no item's parameters take Preparation that way
- path complete-request-completed dropped: not realizable by the generated data (CheckRequest sends complete, not incomplete)
- path tell-teams-teams-told dropped: not realizable by the generated data (WhyMissing sends withdrawalTold, not late)
- path escalate-cancelled dropped: not realizable by the generated data (WhyMissing sends withdrawalTold, not late)
- path check-request-incomplete-arm-5 dropped: not realizable by the generated data (CheckRequest sends complete, not incomplete)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `moved-date-confirmations` | When the Head of People moves the start date, do the teams that had already confirmed confirm again for the new date? | No: only the teams that had not confirmed are asked again. Confirmations already given (laptop and accounts, desk and badge, contract) stand, and those teams are just told the new date. The text says only 'the process continues with the new date', and repeating finished work adds nothing to getting the new hire ready. | assume | Prepare's skipIf spares the teams that confirmed; TellTeams writes date-notice.md, telling them the new date |
| `offer-withdrawn` | How does a withdrawn offer reach the process before day one? | People Ops reports it, and can do so at any point before day one, whichever step is open. Anyone else who hears of a withdrawal, such as the hiring manager, tells People Ops. The onboarding is then cancelled without further approval: the text says it 'is cancelled if the offer is withdrawn at any point before day one', and gives the Head of People a decision only on the late-confirmation escalation. That People Ops is the reporter follows from its ownership of the process; it is not an explicit rule. | assume | People Ops forms before day one: offerWithdrawn to cancelled; the manager and the teams decline to reach Withdrawal, where People Ops reports it (WhyMissing keeps it apart from a late confirmation); see departures |
| `buddy-unavailable` | What happens when the buddy cannot meet the new hire on day one? | People Ops assigns another buddy from the team and the onboarding carries on. The text already has People Ops assign one when none was named; applying that to an absent buddy is normal practice, not text. An absent buddy never stops an onboarding. | fact | Meet: buddyUnavailable to ReplaceBuddy, then Meet; with no other buddy the onboarding goes on to Survey |
| `survey-or-follow-up-refused` | How does the onboarding end when the new hire does not answer the survey, or a needed follow-up is not held? | It should not end on silence: People Ops reminds the new hire, or arranges the follow-up again, and the onboarding stays open, since it 'is complete when the survey is in and, if needed, the follow-up is held'. It is never recorded as cancelled, because the text ties cancellation to an offer withdrawn before day one and this person has already started. If People Ops finally has to give up, it ends complete without it, with a clear note that the survey or follow-up is missing. | assume | Survey: surveyRefused to Remind, then Survey again; FollowUp: followUpArranged asks again; giving up ends complete with closingNote saying what is missing |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- IT is asked again at once, with a note to try the next working day: The model has no pure wait; the form stays open until IT answers. (source: "waiting means IT tries again the next working day")
- The email, day-one and end-of-week forms open as soon as the previous step is done and name their day: The model has no pure wait for a date; the person acts on the day the form names. (source: "The welcome email goes out three working days before the start date")
- People Ops reports a withdrawn offer on its own open form before day one; anyone else declines the open form, which brings the report form to People Ops. During the preparation the report comes once every team has confirmed, declined or passed its date. The forms of the Head of People and of the buddy do not offer it: the Head can cancel, and People Ops can report it when the buddy declines: The model has no event that interrupts the process from any point. (source: "The onboarding is cancelled if the offer is withdrawn at any point before day one")
- The buddy form is addressed to the role buddy and names the buddy in its message: The model addresses roles, not one particular person. (source: "the buddy (named by the manager in the request)")

## Assumptions and ambiguities

- A rule checks the request and writes the note People Ops returns it with: What is missing can be read from the request itself. (source: "People Ops returns the request with a note saying what is missing")
- Working days are Monday to Friday, public holidays not counted, and the confirmations are due at 00:00 UTC of their day: The source gives no calendar. (source: "five working days before the start date")
- The signed contract may be attached to the onboarding request: The source does not say where it would be attached. (source: "if it is not attached")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 2367 lines of JSON; 2 process(es), 30 leaves (0 agent), 33 states with composites;
- library: 54 generated files, 13088 lines; 46 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Onboarding
sequenceDiagram
  participant Onboarding as Onboarding
  actor role_hiring_manager as hiring manager
  actor role_people_ops as people ops
  participant Shared as Run's shared data
  participant Preparation as Preparation
  actor role_it as it
  actor role_facilities as facilities
  actor role_payroll as payroll
  actor role_head_of_people as head of people
  actor role_buddy as buddy
  actor role_new_hire as new hire
  Onboarding->>role_hiring_manager: Request: asks request
  role_hiring_manager-->>Onboarding: answers request
  Onboarding->>role_people_ops: Withdrawal: asks withdrawal
  role_people_ops-->>Onboarding: answers withdrawal
  Onboarding->>role_hiring_manager: CompleteRequest: asks completeRequest
  role_hiring_manager-->>Onboarding: answers completeRequest
  Shared-->>Onboarding: Prepare reads confirmations/*.md
  loop each item of ["IT","Facilities","Payroll"]
    Onboarding->>+Preparation: Prepare spawns Preparation (owner, newHire, jobRole, team, startDate, laptop, contract, confirmBy)
      Preparation->>role_it: OrderLaptop: asks orderLaptop
      role_it-->>Preparation: answers orderLaptop
      Preparation->>role_facilities: PrepareDesk: asks prepareDesk
      role_facilities-->>Preparation: answers prepareDesk
      Preparation->>Shared: Publish writes confirmations/*.md
      Preparation->>role_hiring_manager: PickLaptop: asks pickLaptop
      role_hiring_manager-->>Preparation: answers pickLaptop
      Preparation->>role_payroll: RegisterContract: asks registerContract
      role_payroll-->>Preparation: answers registerContract
      Preparation->>role_people_ops: AskContract: asks askContract
      role_people_ops-->>Preparation: answers askContract
      Note over Preparation: again: PrepareDesk —deskConfirmed→ Publish
      Note over Preparation: again: PickLaptop —otherPicked→ OrderLaptop
      Note over Preparation: again: PickLaptop —waitChosen→ OrderLaptop
      Note over Preparation: again: RegisterContract —contractRegistered→ Publish
      Note over Preparation: again: AskContract —contractGiven→ RegisterContract
    Preparation-->>-Onboarding: withdrawn | unconfirmed | confirmed (Prepare joins)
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
  Onboarding->>role_people_ops: Send: asks send
  role_people_ops-->>Onboarding: answers send
  Onboarding->>role_head_of_people: Escalate: asks escalate
  role_head_of_people-->>Onboarding: answers escalate
  Shared-->>Onboarding: TellTeams reads confirmations/*.md
  Onboarding->>role_buddy: Meet: asks meet
  role_buddy-->>Onboarding: answers meet
  Onboarding->>role_people_ops: AssignBuddy: asks assignBuddy
  role_people_ops-->>Onboarding: answers assignBuddy
  Onboarding->>role_new_hire: Survey: asks survey
  role_new_hire-->>Onboarding: answers survey
  Onboarding->>role_people_ops: ReplaceBuddy: asks replaceBuddy
  role_people_ops-->>Onboarding: answers replaceBuddy
  Onboarding->>role_people_ops: Remind: asks remind
  role_people_ops-->>Onboarding: answers remind
  Onboarding->>role_people_ops: FollowUp: asks followUp
  role_people_ops-->>Onboarding: answers followUp
  Note over Onboarding: again: CompleteRequest —completed→ CheckRequest
  Note over Onboarding: again: CompleteRequest —withdrawalHeard→ Withdrawal
  Note over Onboarding: again: Welcome —withdrawalHeard→ Withdrawal
  Note over Onboarding: again: WhyMissing —withdrawalTold→ Withdrawal
  Note over Onboarding: again: TellManager —managerTold→ Send
  Note over Onboarding: again: TellTeams —teamsTold→ CheckRequest
  Note over Onboarding: again: AssignBuddy —assigned→ Meet
  Note over Onboarding: again: ReplaceBuddy —assigned→ Meet
  Note over Onboarding: again: ReplaceBuddy —noOtherBuddy→ Survey
  Note over Onboarding: again: Remind —reminded→ Survey
```

