# RESULT

Verified with stand-ins, no real agent tried: 2 process(es) compiled by the Formalize3 compiler from `model.json` (3360 lines) into 53 files (19993 lines). 45 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
warning D5 TeamPreparation TeamPreparation/LaptopStage: "LaptopStage" shares 0 cells inside and declares 2 outputs and 5 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Onboarding 101 pairs, 45 covering routes; TeamPreparation 37 pairs, 19 covering routes; 12 ms)
cases: ok (46 table leaves, 24681 cases, 44 from cases.json; 2 events produced only with route data; 824 ms)
  paths-needed: 34 crossings, 32 covered, 2 no path checks; keep 1 of 45 paths: chase-head-reminded
  NEEDED      Onboarding: parameter laptopChoice of TeamPreparation (Prepare → TeamPreparation/WhichTeam): no path checks it where it is used
  NEEDED      Onboarding: parameter contractFile of TeamPreparation (Prepare → TeamPreparation/WhichTeam): no path checks it where it is used
  branches: 12 decision branches, 8 taken by a path
  BRANCH      TeamPreparation/WhichTeam:facilitiesOwns: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      TeamPreparation/WhichTeam:payrollOwns: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      TeamPreparation/ContractAttached:attached: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      TeamPreparation/ContractAttached:notAttached: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
PASS       as-given (completed)
PASS       assign-buddy-assigned (completed)
PASS       assign-buddy-no-buddy (completed)
PASS       cancelled (cancelled)
PASS       chase-head-reminded (completed)
PASS       chase-head-reminder-put-off (completed)
PASS       check-request-cancel-asked (cancelled)
PASS       check-request-check-put-off (completed)
PASS       check-request-complete-sets-2 (completed)
PASS       complete-request-left-to-people-ops (completed)
PASS       complete-request-request-completed-sets-2-not-named (notCompleted)
PASS       complete-request-request-completed-sets-2-stock-choice-instead-not-named (notCompleted)
PASS       complete-request-request-completed-sets (completed)
PASS       complete-request-request-completed (completed)
PASS       completed (completed)
PASS       escalate-cancel-decided (cancelled)
PASS       escalate-moved-once (completed)
PASS       fill-request-filled-in-sets-2-not-named (notCompleted)
PASS       fill-request-filled-in-sets (completed)
PASS       fill-request-filling-put-off (completed)
PASS       follow-up-not-completed (notCompleted)
PASS       meet-new-hire-not-met (completed)
PASS       not-completed (notCompleted)
PASS       prepare-cancel-asked-teams-asked (cancelled)
PASS       rating-check-low-rating (completed)
PASS       request-requested-sets-2-sent-back (completed)
PASS       review-instead-approved-instead (completed)
PASS       review-instead-changes-named (completed)
PASS       review-instead-review-put-off (completed)
PASS       review-rounds-bound (completed)
PASS       revise-email-revision-put-off (completed)
PASS       revise-last-last-revision-put-off (completed)
PASS       send-as-it-stands-last-sending-put-off (completed)
PASS       send-email-sending-put-off (completed)
PASS       team-preparation-stock-choice-instead-choice-put-off-twice (completed)
PASS       team-preparation-stock-choice-instead-other-picked-twice (completed)
PASS       team-preparation-stock-choice-instead-wait-picked-twice (completed)
PASS       team-preparation-stock-choice-other-picked (completed)
PASS       team-preparation-stock-choice-wait-picked (completed)
PASS       tell-manager-telling-put-off (completed)
PASS       tell-new-hire-new-hire-notice-put-off-later-2 (cancelled)
PASS       tell-new-hire-new-hire-notice-put-off-later-3 (cancelled)
PASS       wait-email-day-cancel-asked-teams-asked-asked-again (cancelled)
PASS       wait-email-day-cancel-asked-teams-asked (cancelled)
PASS       write-email-writing-put-off (completed)
  unproved  Onboarding: 33 of 101 pair(s) no path's trace takes, each on a covering route: RequestStage/CheckRequest:reask, RequestStage/FillRequest:cancelAsked, RequestStage/FillRequest:reask, RequestStage/CompleteRequest:cancelAsked, RequestStage/CompleteRequest:reask, TellNewHire:newHireNoticePutOff, TellNewHire:reask, TellTeams:teamsNoticePutOff, TellTeams:reask, PreparationStage/Prepare:childFailed, EmailStage/WriteEmail:cancelAsked, PreparationStage/Escalate:cancelAsked …
  unproved  TeamPreparation: 15 of 37 pair(s) no path's trace takes, each on a covering route: LaptopStage/OrderLaptop:timeOver, LaptopStage/OrderLaptop:reask, PrepareDesk:deskDeclined, PrepareDesk:timeOver, PrepareDesk:reask, LaptopStage/StockChoice:timeOver, LaptopStage/StockChoice:reask, ContractStage/RegisterContract:payrollDeclined, ContractStage/RegisterContract:timeOver, ContractStage/RegisterContract:reask, ContractStage/AskContract:contractDeclined, ContractStage/AskContract:timeOver …
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the waits pass at once: every path no deadline ends;

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Onboarding/WhatToUndo: teamsNotAsked → the end cancelled: sent as cancelled
EVENT   Onboarding/TellTeams: teamsTold → the end cancelled: sent as cancelled
```

## Findings

- contested `D5:TeamPreparation/LaptopStage`: "LaptopStage" shares 0 cells inside and declares 2 outputs and 5 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells The writer's reason: the phase holds a loop of the source, whose steps belong together
- unchecked `needed:Onboarding`: parameter laptopChoice of TeamPreparation (Prepare → TeamPreparation/WhichTeam): no path checks it where it is used
- unchecked `needed:Onboarding`: parameter contractFile of TeamPreparation (Prepare → TeamPreparation/WhichTeam): no path checks it where it is used

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `completed` | `completed` | the shortest route to the end `completed` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `not-completed` | `notCompleted` | the shortest route to the end `notCompleted` |
| `review-rounds-bound` | `completed` | loop `reviewRounds` taken 1 time(s), then `lastChangesAsked` |
| `check-request-check-put-off` | `completed` | `CheckRequest` sends `checkPutOff` back to `CheckRequest` twice, the second round with the same answers |
| `complete-request-request-completed` | `completed` | `CompleteRequest` sends `requestCompleted` back to `CheckRequest` twice, the second round with the same answers |
| `complete-request-left-to-people-ops` | `completed` | `CompleteRequest` sends `leftToPeopleOps` back to `FillRequest` once |
| `fill-request-filling-put-off` | `completed` | `FillRequest` sends `fillingPutOff` back to `FillRequest` twice, the second round with the same answers |
| `escalate-moved-once` | `completed` | `Escalate` sends `moved` back to `SetDates` once |
| `escalate-cancel-decided` | `cancelled` | `Escalate` sends `cancelDecided` back to `TellTeams` once |
| `chase-head-reminded` | `completed` | `ChaseHead` sends `reminded` back to `Escalate` twice, the second round with the same answers |
| `chase-head-reminder-put-off` | `completed` | `ChaseHead` sends `reminderPutOff` back to `ChaseHead` twice, the second round with the same answers |
| `write-email-writing-put-off` | `completed` | `WriteEmail` sends `writingPutOff` back to `WriteEmail` twice, the second round with the same answers |
| `revise-email-revision-put-off` | `completed` | `ReviseEmail` sends `revisionPutOff` back to `ReviseEmail` twice, the second round with the same answers |
| `review-instead-approved-instead` | `completed` | `ReviewInstead` sends `approvedInstead` back to `WaitEmailDay` once |
| `review-instead-changes-named` | `completed` | `ReviewInstead` sends `changesNamed` back to `ReviseLast` once |
| `review-instead-review-put-off` | `completed` | `ReviewInstead` sends `reviewPutOff` back to `ReviewInstead` twice, the second round with the same answers |
| `revise-last-last-revision-put-off` | `completed` | `ReviseLast` sends `lastRevisionPutOff` back to `ReviseLast` twice, the second round with the same answers |
| `send-email-sending-put-off` | `completed` | `SendEmail` sends `sendingPutOff` back to `SendEmail` twice, the second round with the same answers |
| `send-as-it-stands-last-sending-put-off` | `completed` | `SendAsItStands` sends `lastSendingPutOff` back to `SendAsItStands` twice, the second round with the same answers |
| `tell-manager-telling-put-off` | `completed` | `TellManager` sends `tellingPutOff` back to `TellManager` twice, the second round with the same answers |
| `assign-buddy-assigned` | `completed` | `AssignBuddy` sends `assigned` back to `MeetNewHire` once |
| `check-request-cancel-asked` | `cancelled` | `CheckRequest` is cancelled: `cancelAsked` |
| `assign-buddy-no-buddy` | `completed` | `AssignBuddy` sends `noBuddy`, declined |
| `meet-new-hire-not-met` | `completed` | `MeetNewHire` sends `notMet`, declined |
| `rating-check-low-rating` | `completed` | `RatingCheck` sends `lowRating` |
| `follow-up-not-completed` | `notCompleted` | `FollowUp` sends `notCompleted`, declined |
| `check-request-complete-sets-2` | `completed` | `CheckRequest` sets `contract` where not `has(answer.contract)` |
| `complete-request-request-completed-sets` | `completed` | `CompleteRequest` sets `buddy` where `has(answer.buddy)` |
| `fill-request-filled-in-sets` | `completed` | `FillRequest` sets `buddy` where `has(answer.buddy)` |
| `team-preparation-stock-choice-instead-other-picked-twice` | `completed` | one TeamPreparation: `StockChoiceInstead` sends `otherPicked` back to `KeepModel` twice, on the route of `completed` |
| `team-preparation-stock-choice-instead-wait-picked-twice` | `completed` | one TeamPreparation: `StockChoiceInstead` sends `waitPicked` back to `NextWorkingDay` twice, on the route of `completed` |
| `team-preparation-stock-choice-instead-choice-put-off-twice` | `completed` | one TeamPreparation: `StockChoiceInstead` sends `choicePutOff` back to `StockChoiceInstead` twice, on the route of `completed` |
| `team-preparation-stock-choice-other-picked` | `completed` | one TeamPreparation: `StockChoice` sends `otherPicked`, on the route of `completed` |
| `team-preparation-stock-choice-wait-picked` | `completed` | one TeamPreparation: `StockChoice` sends `waitPicked`, on the route of `completed` |
| `prepare-cancel-asked-teams-asked` | `cancelled` | `Prepare` is cancelled: `cancelAsked`; there `WhatToUndo` sends `teamsAsked` (speculative) |
| `wait-email-day-cancel-asked-teams-asked` | `cancelled` | `WaitEmailDay` is cancelled: `cancelAsked`; there `WhatToUndo` sends `teamsAsked` |
| `complete-request-request-completed-sets-2-not-named` | `notCompleted` | `CompleteRequest` sets `buddy` where not `has(answer.buddy)`; there `BuddyNamed` sends `notNamed` |
| `fill-request-filled-in-sets-2-not-named` | `notCompleted` | `FillRequest` sets `buddy` where not `has(answer.buddy)`; there `BuddyNamed` sends `notNamed` |
| `tell-new-hire-new-hire-notice-put-off-later-2` | `cancelled` | `TellNewHire` sends `newHireNoticePutOff` back to `TellNewHire` twice, the second round with the same answers, once the data leads there |
| `tell-new-hire-new-hire-notice-put-off-later-3` | `cancelled` | `TellNewHire` sends `newHireNoticePutOff` back to `TellNewHire` twice, the second round with the same answers, once the data leads there |
| `request-requested-sets-2-sent-back` | `completed` | `Request` sets `name` where not `has(answer.name)`, `role` where not `has(answer.role)`, `team` where not `has(answer.team)`, `startDate` where not `has(answer.startDate)` and 2 more; `CheckRequest` sends it back (`returned`), and takes it once it is complete |
| `complete-request-request-completed-sets-2-stock-choice-instead-not-named` | `notCompleted` | `CompleteRequest` sets `buddy` where not `has(answer.buddy)`; a child sends `otherPicked` at `StockChoiceInstead`; there `BuddyNamed` sends `notNamed` |
| `as-given` | `completed` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `wait-email-day-cancel-asked-teams-asked-asked-again` | `cancelled` | `WaitEmailDay` is cancelled: `cancelAsked`; there `WhatToUndo` sends `teamsAsked`; asked again first (a needed answer left blank): `WriteEmail` (speculative) |

Notes:
- no writer of escalateAt before it is read
- no writer of emailSent before it is read
- path tell-teams-teams-notice-put-off dropped: not realizable by the generated data (WhatToUndo sends cancelled, not teamsAsked)
- path tell-teams-teams-notice-put-off-once dropped: not realizable by the generated data (WhatToUndo sends cancelled, not teamsAsked)
- path tell-new-hire-new-hire-notice-put-off-once dropped: not realizable by the generated data (WhatToUndo sends cancelled, not emailWasSent)
- path team-preparation-order-laptop-time-over-late dropped: not realizable by the generated data (Prepare: TeamPreparation never sends OrderLaptop:timeOver)
- path team-preparation-order-laptop-time-over-late-elsewhere dropped: not realizable by the generated data (Escalate sends reask, not moved)
- path team-preparation-stock-choice-time-over-late dropped: not realizable by the generated data (Prepare: TeamPreparation never sends StockChoice:timeOver)
- path team-preparation-stock-choice-time-over-late-elsewhere dropped: not realizable by the generated data (Escalate sends reask, not moved)
- path team-preparation-stock-choice-instead-time-over-late dropped: not realizable by the generated data (Prepare: TeamPreparation never sends StockChoiceInstead:timeOver)
- path team-preparation-stock-choice-instead-time-over-late-elsewhere dropped: not realizable by the generated data (Escalate sends reask, not moved)
- path team-preparation-prepare-desk-desk-declined dropped: not realizable by the generated data (Prepare: TeamPreparation never sends PrepareDesk:deskDeclined)
- path team-preparation-prepare-desk-desk-declined-elsewhere dropped: not realizable by the generated data (Escalate sends reask, not moved)
- path team-preparation-prepare-desk-time-over-late dropped: not realizable by the generated data (Prepare: TeamPreparation never sends PrepareDesk:timeOver)
- path team-preparation-prepare-desk-time-over-late-elsewhere dropped: not realizable by the generated data (Escalate sends reask, not moved)
- path team-preparation-ask-contract-contract-declined dropped: not realizable by the generated data (Prepare: TeamPreparation never sends AskContract:contractDeclined)
- path team-preparation-ask-contract-contract-declined-elsewhere dropped: not realizable by the generated data (Prepare: TeamPreparation never sends AskContract:contractDeclined)
- path team-preparation-ask-contract-time-over-late dropped: not realizable by the generated data (Prepare: TeamPreparation never sends AskContract:timeOver)
- path team-preparation-ask-contract-time-over-late-elsewhere dropped: not realizable by the generated data (Prepare: TeamPreparation never sends AskContract:timeOver)
- path team-preparation-register-contract-payroll-declined dropped: not realizable by the generated data (Prepare: TeamPreparation never sends RegisterContract:payrollDeclined)
- path team-preparation-register-contract-payroll-declined-elsewhere dropped: not realizable by the generated data (Escalate sends reask, not moved)
- path team-preparation-register-contract-time-over-late dropped: not realizable by the generated data (Prepare: TeamPreparation never sends RegisterContract:timeOver)
- path team-preparation-register-contract-time-over-late-elsewhere dropped: not realizable by the generated data (Escalate sends reask, not moved)
- path escalate-moved-none dropped: not realizable by the generated data (Escalate sends reask, not moved)
- path tell-new-hire-new-hire-notice-put-off-later dropped: not realizable by the generated data (WhatToUndo sends teamsAsked, not emailWasSent)
- path fill-request-filled-in-sets-2-stock-choice-instead dropped: not realizable by the generated data (BuddyNamed sends notNamed, not named)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `withdrawal` | Who records that the offer is withdrawn? | People Ops records that the offer is withdrawn. They own the process, and whoever hears of the withdrawal tells them. | assume | Onboarding.cancel (role people ops) |
| `declinedBefore` | What happens when someone turns down a step before day one (the request, the email, its review), or the Head of People decides nothing? | People Ops takes the step over; the onboarding is not cancelled. The text cancels for a withdrawn offer ("The onboarding is cancelled if the offer is withdrawn") or when the Head of People decides to cancel, so someone declining or not deciding should not end a hire that still stands. If it is the Head of People who decides nothing, People Ops keeps chasing them for the decision and does not move or cancel the date on their behalf. | assume | FillRequest, ReviewInstead, StockChoiceInstead (People Ops in the manager's place); ChaseHead; a step People Ops itself puts off stays open |
| `declinedAfter` | What happens when the buddy meeting, the survey or the follow-up does not take place? | If the survey is not in, or a required follow-up is not held, the onboarding ends as not completed: "the onboarding is complete when the survey is in and, if needed, the follow-up is held". A missed buddy meeting does not by itself block completion, since the text does not make it a condition. In practice People Ops would arrange another buddy. | assume | Survey and FollowUp declines to notCompleted; MeetNewHire notMet to AssignBuddy, whose noBuddy goes on to WaitWeekEnd |
| `movedDate` | When the start date is moved, do teams that already confirmed confirm again? | No. Teams that already confirmed do not confirm again, and only the outstanding teams carry on. The laptop, accounts, desk and contract already confirmed normally carry over, and the welcome email and deadlines use the new date. This is practice, not text. | assume | Prepare.spawn.skipIf; Escalate moved to SetDates, which counts the dates anew |
| `teamRefuses` | When a team says before the deadline that it cannot do its part, when does the Head of People hear of it? | Without waiting for the deadline. The escalation exists so the Head of People can move or cancel the date, and waiting once a team has said it cannot deliver only loses time. An IT out-of-stock case where the manager chooses to wait is not a refusal, because IT tries again the next working day. | assume | TeamPreparation: a team's decline goes to HandBack and the end unconfirmed, which Prepare.missing sends to the escalation; waitPicked goes to NextWorkingDay |
| `secondRound` | After the second round of changes, does the manager see the email once more before it is sent? | No. After the changes from the second round are made, People Ops sends the email as it stands and tells the manager. This reads "at most two rounds; after that People Ops sends it as it stands and tells the manager" as allowing no further review. | assume | loop reviewRounds: the second request goes to ReviseLast, ComposeLast, SendAsItStands, TellManager |
| `undo` | When the onboarding is cancelled, must anything be undone (laptop, accounts, badge, contract, a welcome email already sent)? | People Ops tells IT, Facilities and Payroll to undo their part (cancel or return the laptop, disable the accounts, release the badge and desk, void the contract registration). If the welcome email has already gone out, People Ops also tells the new hire it no longer applies. This is practice, not text: live accounts and a badge should not be left for someone who is not joining. A notice to the teams is enough, with no further tracking needed in this process. | fact | WhatToUndo, TellNewHire, TellTeams after Onboarding.cancel; TellTeams after Escalate.cancelDecided |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- IT tries again after one day, not on the next working day: A wait takes a fixed duration or a time computed from data, and no expression reads today's date; after a Friday the form opens on Saturday and waits for IT until Monday. (source: "waiting means IT tries again the next working day")
- The buddy, the new hire and the hiring manager are addressed as roles, their names shown in the message: A form is addressed to a role, not to one particular person. (source: "the buddy (named by the manager in the request)")

## Assumptions and ambiguities

- Working days are Monday to Friday, days begin at 00:00 UTC, and public holidays are not counted: The source names no calendar. (source: "working days")
- The survey opens on the Friday of the week the new hire starts: The source says only the end of the week. (source: "At the end of the week")
- An email ready later than three working days before the start date is sent at once: The due time has passed, and the new hire still needs it. (source: "The welcome email goes out three working days before the start date")
- The run opens the escalation to the Head of People on People Ops' behalf: The deadline and the unconfirmed teams are data; People Ops has nothing to decide there. (source: "People Ops escalates to the Head of People")
- People Ops may attach the signed contract when it checks the request; files are given as a path or link: The request does not list the contract, and forms take text. (source: "if it is not attached")
- A moved start date is later than the one it replaces: The teams are already late for the present date. (source: "moves the start date")
- People Ops assigns a missing buddy on day one: The source puts it in the step of day one. (source: "If no buddy was named, People Ops assigns one from the team")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 3360 lines of JSON; 2 process(es), 46 leaves (0 agent), 55 states with composites;
- library: 53 generated files, 19993 lines; 45 generated paths.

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
  Note over Onboarding: RequestStage
  Onboarding->>role_hiring_manager: Request: asks request
  role_hiring_manager-->>Onboarding: answers request
  Onboarding->>role_people_ops: Request: asks withdrawRequest
  role_people_ops-->>Onboarding: answers withdrawRequest
  Onboarding->>role_people_ops: CheckRequest: asks checkRequest
  role_people_ops-->>Onboarding: answers checkRequest
  Onboarding->>role_people_ops: CheckRequest: asks withdrawCheckRequest
  role_people_ops-->>Onboarding: answers withdrawCheckRequest
  Onboarding->>role_people_ops: FillRequest: asks fillRequest
  role_people_ops-->>Onboarding: answers fillRequest
  Onboarding->>role_people_ops: FillRequest: asks withdrawFillRequest
  role_people_ops-->>Onboarding: answers withdrawFillRequest
  Onboarding->>role_hiring_manager: CompleteRequest: asks completeRequest
  role_hiring_manager-->>Onboarding: answers completeRequest
  Onboarding->>role_people_ops: CompleteRequest: asks withdrawCompleteRequest
  role_people_ops-->>Onboarding: answers withdrawCompleteRequest
  Note over Onboarding: again: FillRequest —filledIn→ CheckRequest
  Note over Onboarding: again: CompleteRequest —requestCompleted→ CheckRequest
  Note over Onboarding: again: CompleteRequest —leftToPeopleOps→ FillRequest
  Note over Onboarding: PreparationStage
  Onboarding->>role_people_ops: Prepare: asks withdrawPrepare
  role_people_ops-->>Onboarding: answers withdrawPrepare
  Shared-->>Onboarding: Prepare reads confirmed/*.md
  loop each item of constants.teams
    Onboarding->>+TeamPreparation: Prepare spawns TeamPreparation (owner, name, role, hiringTeam, startDate, laptopChoice, contractFile, escalateAt)
      Note over TeamPreparation: LaptopStage
      TeamPreparation->>role_it: OrderLaptop: asks orderLaptop
      role_it-->>TeamPreparation: answers orderLaptop
      TeamPreparation->>role_hiring_manager: StockChoice: asks stockChoice
      role_hiring_manager-->>TeamPreparation: answers stockChoice
      TeamPreparation->>Shared: KeepModel writes kept/*.md
      TeamPreparation->>role_people_ops: StockChoiceInstead: asks stockChoiceInstead
      role_people_ops-->>TeamPreparation: answers stockChoiceInstead
      Note over TeamPreparation: again: KeepModel —modelKept→ OrderLaptop
      Note over TeamPreparation: again: NextWorkingDay —dayPassed→ OrderLaptop
      Note over TeamPreparation: again: StockChoiceInstead —otherPicked→ KeepModel
      Note over TeamPreparation: again: StockChoiceInstead —waitPicked→ NextWorkingDay
      TeamPreparation->>role_facilities: PrepareDesk: asks prepareDesk
      role_facilities-->>TeamPreparation: answers prepareDesk
      Note over TeamPreparation: ContractStage
      TeamPreparation->>role_payroll: RegisterContract: asks registerContract
      role_payroll-->>TeamPreparation: answers registerContract
      TeamPreparation->>role_people_ops: AskContract: asks askContract
      role_people_ops-->>TeamPreparation: answers askContract
      TeamPreparation->>Shared: KeepContract writes kept/*.md
      Note over TeamPreparation: again: KeepContract —contractKept→ RegisterContract
      TeamPreparation->>Shared: Publish writes confirmed/*.md
      TeamPreparation->>Shared: Publish writes kept/*.md
      TeamPreparation->>Shared: HandBack writes kept/*.md
      Note over TeamPreparation: again: LaptopStage —timeOver→ HandBack
      Note over TeamPreparation: again: PrepareDesk —deskConfirmed→ Publish
      Note over TeamPreparation: again: PrepareDesk —deskDeclined→ HandBack
      Note over TeamPreparation: again: PrepareDesk —timeOver→ HandBack
      Note over TeamPreparation: again: ContractStage —contractDeclined→ HandBack
      Note over TeamPreparation: again: ContractStage —timeOver→ HandBack
      Note over TeamPreparation: again: ContractStage —contractRegistered→ Publish
      Note over TeamPreparation: again: ContractStage —payrollDeclined→ HandBack
    TeamPreparation-->>-Onboarding: confirmed | unconfirmed (Prepare joins)
  end
  Shared-->>Onboarding: RecordConfirmations reads confirmed/*.md
  Shared-->>Onboarding: RecordConfirmations reads confirmed/facilities.md
  Shared-->>Onboarding: ListUnconfirmed reads confirmed/*.md
  Shared-->>Onboarding: ListUnconfirmed reads kept/it.md
  Shared-->>Onboarding: ListUnconfirmed reads kept/payroll.md
  Onboarding->>role_head_of_people: Escalate: asks escalate
  role_head_of_people-->>Onboarding: answers escalate
  Onboarding->>role_people_ops: Escalate: asks withdrawEscalate
  role_people_ops-->>Onboarding: answers withdrawEscalate
  Onboarding->>role_people_ops: ChaseHead: asks chaseHead
  role_people_ops-->>Onboarding: answers chaseHead
  Onboarding->>role_people_ops: ChaseHead: asks withdrawChaseHead
  role_people_ops-->>Onboarding: answers withdrawChaseHead
  Note over Onboarding: again: Escalate —moved→ SetDates
  Note over Onboarding: again: ChaseHead —reminded→ Escalate
  Onboarding->>role_people_ops: TellNewHire: asks tellNewHire
  role_people_ops-->>Onboarding: answers tellNewHire
  Onboarding->>role_people_ops: TellTeams: asks tellTeams
  role_people_ops-->>Onboarding: answers tellTeams
  Note over Onboarding: EmailStage
  Onboarding->>role_people_ops: WriteEmail: asks writeEmail
  role_people_ops-->>Onboarding: answers writeEmail
  Onboarding->>role_people_ops: WriteEmail: asks withdrawWriteEmail
  role_people_ops-->>Onboarding: answers withdrawWriteEmail
  Onboarding->>role_hiring_manager: ReviewEmail: asks reviewEmail
  role_hiring_manager-->>Onboarding: answers reviewEmail
  Onboarding->>role_people_ops: ReviewEmail: asks withdrawReviewEmail
  role_people_ops-->>Onboarding: answers withdrawReviewEmail
  Onboarding->>role_people_ops: ReviseLast: asks reviseLast
  role_people_ops-->>Onboarding: answers reviseLast
  Onboarding->>role_people_ops: ReviseLast: asks withdrawReviseLast
  role_people_ops-->>Onboarding: answers withdrawReviseLast
  Onboarding->>role_people_ops: ReviseEmail: asks reviseEmail
  role_people_ops-->>Onboarding: answers reviseEmail
  Onboarding->>role_people_ops: ReviseEmail: asks withdrawReviseEmail
  role_people_ops-->>Onboarding: answers withdrawReviseEmail
  Onboarding->>role_people_ops: ReviewInstead: asks reviewInstead
  role_people_ops-->>Onboarding: answers reviewInstead
  Onboarding->>role_people_ops: ReviewInstead: asks withdrawReviewInstead
  role_people_ops-->>Onboarding: answers withdrawReviewInstead
  Note over Onboarding: again: ReviseEmail —revised→ ComposeEmail
  Note over Onboarding: again: ReviewInstead —changesNamed→ ReviseLast
  Onboarding->>role_people_ops: WaitEmailDay: asks withdrawWaitEmailDay
  role_people_ops-->>Onboarding: answers withdrawWaitEmailDay
  Onboarding->>role_people_ops: WaitEmailDayUnapproved: asks withdrawWaitEmailDayUnapproved
  role_people_ops-->>Onboarding: answers withdrawWaitEmailDayUnapproved
  Onboarding->>role_people_ops: SendEmail: asks sendEmail
  role_people_ops-->>Onboarding: answers sendEmail
  Onboarding->>role_people_ops: SendEmail: asks withdrawSendEmail
  role_people_ops-->>Onboarding: answers withdrawSendEmail
  Onboarding->>role_people_ops: SendAsItStands: asks sendAsItStands
  role_people_ops-->>Onboarding: answers sendAsItStands
  Onboarding->>role_people_ops: SendAsItStands: asks withdrawSendAsItStands
  role_people_ops-->>Onboarding: answers withdrawSendAsItStands
  Onboarding->>role_people_ops: WaitDayOne: asks withdrawWaitDayOne
  role_people_ops-->>Onboarding: answers withdrawWaitDayOne
  Onboarding->>role_people_ops: TellManager: asks tellManager
  role_people_ops-->>Onboarding: answers tellManager
  Onboarding->>role_people_ops: TellManager: asks withdrawTellManager
  role_people_ops-->>Onboarding: answers withdrawTellManager
  Note over Onboarding: BuddyStage
  Onboarding->>role_buddy: MeetNewHire: asks meetNewHire
  role_buddy-->>Onboarding: answers meetNewHire
  Onboarding->>role_people_ops: AssignBuddy: asks assignBuddy
  role_people_ops-->>Onboarding: answers assignBuddy
  Note over Onboarding: again: MeetNewHire —notMet→ AssignBuddy
  Note over Onboarding: again: AssignBuddy —assigned→ MeetNewHire
  Note over Onboarding: SurveyStage
  Onboarding->>role_new_hire: Survey: asks survey
  role_new_hire-->>Onboarding: answers survey
  Onboarding->>role_people_ops: FollowUp: asks followUp
  role_people_ops-->>Onboarding: answers followUp
  Note over Onboarding: again: PreparationStage —cancelAsked→ WhatToUndo
  Note over Onboarding: again: PreparationStage —cancelDecided→ TellTeams
  Note over Onboarding: again: TellNewHire —newHireTold→ TellTeams
  Note over Onboarding: again: EmailStage —cancelAsked→ WhatToUndo
  Note over Onboarding: again: EmailStage —approvedInstead→ WaitEmailDay
  Note over Onboarding: again: WaitEmailDay —cancelAsked→ WhatToUndo
  Note over Onboarding: again: WaitEmailDayUnapproved —cancelAsked→ WhatToUndo
  Note over Onboarding: again: SendEmail —cancelAsked→ WhatToUndo
  Note over Onboarding: again: SendAsItStands —cancelAsked→ WhatToUndo
  Note over Onboarding: again: WaitDayOne —cancelAsked→ WhatToUndo
  Note over Onboarding: again: TellManager —told→ WaitDayOne
  Note over Onboarding: again: TellManager —cancelAsked→ WhatToUndo
  Note over Onboarding: again: BuddyStage —met→ WaitWeekEnd
```

