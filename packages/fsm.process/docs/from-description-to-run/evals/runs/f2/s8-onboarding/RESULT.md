# RESULT

Verified with stand-ins, no real agent tried: 2 process(es) compiled by the Formalize3 compiler from `model.json` (2606 lines) into 50 files (14847 lines). 42 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
warning D5 TeamPreparation TeamPreparation/Laptop: "Laptop" shares 0 cells inside and declares 2 outputs and 5 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Onboarding 61 pairs, 24 covering routes; TeamPreparation 31 pairs, 16 covering routes; 7 ms)
cases: ok (35 table leaves, 9064 cases, 33 from cases.json; 470 ms)
  paths-needed: 34 crossings, 31 covered, 3 no path checks; keep 1 of 37 paths: check-request-incomplete-arm-1
  NEEDED      Onboarding: parameter laptopChoice of TeamPreparation (Prepare → TeamPreparation/ChooseTeam): no path checks it where it is used
  NEEDED      Onboarding: parameter attachedContract of TeamPreparation (Prepare → TeamPreparation/CheckContract): no path checks it where it is used
  NEEDED      Onboarding: parameter settledContract of TeamPreparation (Prepare → TeamPreparation/CheckContract): no path checks it where it is used
  branches: 11 decision branches, 11 taken by a path
PASS       answer-survey-survey-declined (completed)
PASS       assign-buddy-buddy-assigned (completed)
PASS       assign-buddy-cancelled (cancelled)
PASS       await-email-date-cancelled-asked-again (cancelled)
PASS       await-email-date-cancelled (cancelled)
PASS       cancelled (cancelled)
PASS       change-rounds-bound (completed)
PASS       change-rounds-twice (cancelled)
PASS       check-request-incomplete-arm-1 (completed)
PASS       check-request-incomplete-arm-2 (completed)
PASS       check-request-incomplete-arm-3 (completed)
PASS       check-request-incomplete-arm-4 (completed)
PASS       complete-request-cancelled-asked-again (cancelled)
PASS       complete-request-cancelled (cancelled)
PASS       complete-request-request-completed-once (completed)
PASS       completed (completed)
PASS       decide-date-cancelled-2 (cancelled)
PASS       decide-date-cancelled (cancelled)
PASS       decide-date-date-moved (completed)
PASS       fill-request-cancelled-asked-again (cancelled)
PASS       fill-request-cancelled (cancelled)
PASS       follow-up-follow-up-declined (completed)
PASS       follow-up-follow-up-held (completed)
PASS       prepare-cancelled (cancelled)
PASS       replace-buddy-buddy-replaced (completed)
PASS       replace-buddy-replacement-declined (completed)
PASS       return-request-cancelled (cancelled)
PASS       review-email-review-declined (completed)
PASS       send-email-cancelled (cancelled)
PASS       team-preparation-check-contract-not-attached-given (completed)
PASS       team-preparation-choose-laptop-refused-elsewhere (completed)
PASS       team-preparation-choose-laptop-wait-chosen (completed)
PASS       team-preparation-give-contract-refused-elsewhere-given (completed)
PASS       team-preparation-order-laptop-out-of-stock (completed)
PASS       team-preparation-prepare-desk-refused-elsewhere (completed)
PASS       team-preparation-register-contract-refused-elsewhere (completed)
PASS       write-email-cancelled (cancelled)
AMBIGUOUS  cancelled: its checks also pass on fill-request-cancelled-asked-again (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
  unproved  Onboarding: 13 of 61 pair(s) no path's trace takes, each on a covering route: Request/CompleteRequest:reask, Prepare:childFailed, DecideDate:reask, Email/ReviewEmail:cancelled, Email/ReviewEmail:reask, SendEmail:reask, AwaitDayOne:cancelled, AwaitDayOne:reask, AssignBuddy:reask, MeetBuddy:reask, ReplaceBuddy:reask, Survey/AnswerSurvey:reask …
  unproved  TeamPreparation: 10 of 31 pair(s) no path's trace takes, each on a covering route: Laptop/OrderLaptop:unconfirmed, Laptop/OrderLaptop:reask, PrepareDesk:unconfirmed, PrepareDesk:reask, Laptop/ChooseLaptop:unconfirmed, Laptop/ChooseLaptop:reask, Contract/RegisterContract:unconfirmed, Contract/RegisterContract:reask, Contract/GiveContract:unconfirmed, Contract/GiveContract:reask
(the paths a deadline ends, the timers shortened:)
PASS       team-preparation-choose-laptop-unconfirmed-elsewhere (completed)
PASS       team-preparation-give-contract-unconfirmed-elsewhere-given (completed)
PASS       team-preparation-order-laptop-unconfirmed-elsewhere (completed)
PASS       team-preparation-prepare-desk-unconfirmed-elsewhere (completed)
PASS       team-preparation-register-contract-unconfirmed-elsewhere (completed)
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Onboarding/FillRequest: requestDropped → the end cancelled: sent as cancelled
EVENT   Onboarding/ReturnRequest: offerWithdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/CompleteRequest: requestDropped → the end cancelled: sent as cancelled
EVENT   Onboarding/DecideDate: headCancelled → the end cancelled: sent as cancelled
EVENT   Onboarding/WriteEmail: offerWithdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/SendEmail: offerWithdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/AssignBuddy: offerWithdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/RecordClose: recorded → the end completed: sent as completed
EVENT   TeamPreparation/OrderLaptop: workDeclined → the end refused: sent as refused
EVENT   TeamPreparation/OrderLaptop: deadlinePassed → the end unconfirmed: sent as unconfirmed
EVENT   TeamPreparation/ChooseLaptop: workDeclined → the end refused: sent as refused
EVENT   TeamPreparation/ChooseLaptop: deadlinePassed → the end unconfirmed: sent as unconfirmed
EVENT   TeamPreparation/PrepareDesk: workDeclined → the end refused: sent as refused
EVENT   TeamPreparation/PrepareDesk: deadlinePassed → the end unconfirmed: sent as unconfirmed
EVENT   TeamPreparation/GiveContract: workDeclined → the end refused: sent as refused
EVENT   TeamPreparation/GiveContract: deadlinePassed → the end unconfirmed: sent as unconfirmed
EVENT   TeamPreparation/RegisterContract: workDeclined → the end refused: sent as refused
EVENT   TeamPreparation/RegisterContract: deadlinePassed → the end unconfirmed: sent as unconfirmed
EVENT   TeamPreparation/Publish: published → the end confirmed: sent as confirmed
```

## Findings

- contested `D5:TeamPreparation/Laptop`: "Laptop" shares 0 cells inside and declares 2 outputs and 5 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells The writer's reason: the phase holds a loop of the source, whose steps belong together

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `completed` | `completed` | the shortest route to the end `completed` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `change-rounds-bound` | `completed` | loop `changeRounds` taken 2 time(s), then `roundsSpent` |
| `complete-request-request-completed-once` | `completed` | `CompleteRequest` sends `requestCompleted` back to `CheckRequest` once |
| `decide-date-date-moved` | `completed` | `DecideDate` sends `dateMoved` back to `Schedule` twice, the second round with the same answers |
| `assign-buddy-buddy-assigned` | `completed` | `AssignBuddy` sends `buddyAssigned` back to `AwaitDayOne` once |
| `replace-buddy-buddy-replaced` | `completed` | `ReplaceBuddy` sends `buddyReplaced` back to `MeetBuddy` twice, the second round with the same answers |
| `replace-buddy-replacement-declined` | `completed` | `ReplaceBuddy` sends `replacementDeclined` back to `ReplaceBuddy` twice, the second round with the same answers |
| `follow-up-follow-up-held` | `completed` | `FollowUp` sends `followUpHeld` back to `RecordClose` once |
| `follow-up-follow-up-declined` | `completed` | `FollowUp` sends `followUpDeclined` back to `RecordClose` once |
| `fill-request-cancelled` | `cancelled` | `FillRequest` is cancelled: `cancelled` |
| `prepare-cancelled` | `cancelled` | `Prepare` is cancelled: `cancelled` (speculative) |
| `await-email-date-cancelled` | `cancelled` | `AwaitEmailDate` is cancelled: `cancelled` |
| `return-request-cancelled` | `cancelled` | `ReturnRequest` sends `cancelled`, declined |
| `complete-request-cancelled` | `cancelled` | `CompleteRequest` sends `cancelled`, declined |
| `decide-date-cancelled` | `cancelled` | `DecideDate` sends `cancelled` |
| `decide-date-cancelled-2` | `cancelled` | `DecideDate` sends `cancelled`, declined |
| `write-email-cancelled` | `cancelled` | `WriteEmail` sends `cancelled`, declined |
| `review-email-review-declined` | `completed` | `ReviewEmail` sends `reviewDeclined`, declined |
| `send-email-cancelled` | `cancelled` | `SendEmail` sends `cancelled`, declined |
| `assign-buddy-cancelled` | `cancelled` | `AssignBuddy` sends `cancelled`, declined |
| `answer-survey-survey-declined` | `completed` | `AnswerSurvey` sends `surveyDeclined`, declined |
| `check-request-incomplete-arm-1` | `completed` | `CheckRequest` sends `incomplete` by the arm 1 of its condition: `vars.newHire == ""` |
| `check-request-incomplete-arm-2` | `completed` | `CheckRequest` sends `incomplete` by the arm 2 of its condition: `vars.jobRole == ""` |
| `check-request-incomplete-arm-3` | `completed` | `CheckRequest` sends `incomplete` by the arm 3 of its condition: `vars.hireTeam == ""` |
| `check-request-incomplete-arm-4` | `completed` | `CheckRequest` sends `incomplete` by the arm 4 of its condition: `vars.startDate == ""` |
| `change-rounds-twice` | `cancelled` | loop `changeRounds` taken twice, then left before its bound |
| `team-preparation-order-laptop-out-of-stock` | `completed` | one TeamPreparation: `OrderLaptop` sends `outOfStock`, on the route of `completed` |
| `team-preparation-order-laptop-unconfirmed-elsewhere` | `completed` | one TeamPreparation: `OrderLaptop` sends `unconfirmed`, on the route of `decide-date-date-moved` |
| `team-preparation-choose-laptop-wait-chosen` | `completed` | one TeamPreparation: `ChooseLaptop` sends `waitChosen`, on the route of `completed` |
| `team-preparation-choose-laptop-refused-elsewhere` | `completed` | one TeamPreparation: `ChooseLaptop` sends `refused`, on the route of `decide-date-date-moved` |
| `team-preparation-choose-laptop-unconfirmed-elsewhere` | `completed` | one TeamPreparation: `ChooseLaptop` sends `unconfirmed`, on the route of `decide-date-date-moved` |
| `team-preparation-prepare-desk-refused-elsewhere` | `completed` | one TeamPreparation: `PrepareDesk` sends `refused`, on the route of `decide-date-date-moved` |
| `team-preparation-prepare-desk-unconfirmed-elsewhere` | `completed` | one TeamPreparation: `PrepareDesk` sends `unconfirmed`, on the route of `decide-date-date-moved` |
| `team-preparation-check-contract-not-attached-given` | `completed` | one TeamPreparation: `CheckContract` sends `notAttached`, on the route of `completed` with {"contractFile":""} |
| `team-preparation-give-contract-refused-elsewhere-given` | `completed` | one TeamPreparation: `GiveContract` sends `refused`, on the route of `decide-date-date-moved` with {"contractFile":""} |
| `team-preparation-give-contract-unconfirmed-elsewhere-given` | `completed` | one TeamPreparation: `GiveContract` sends `unconfirmed`, on the route of `decide-date-date-moved` with {"contractFile":""} |
| `team-preparation-register-contract-refused-elsewhere` | `completed` | one TeamPreparation: `RegisterContract` sends `refused`, on the route of `decide-date-date-moved` |
| `team-preparation-register-contract-unconfirmed-elsewhere` | `completed` | one TeamPreparation: `RegisterContract` sends `unconfirmed`, on the route of `decide-date-date-moved` |
| `await-email-date-cancelled-asked-again` | `cancelled` | `AwaitEmailDate` is cancelled: `cancelled`; asked again first (a needed answer left blank, a cancel declined): `WriteEmail`, `AwaitEmailDate` (speculative) |
| `fill-request-cancelled-asked-again` | `cancelled` | `FillRequest` is cancelled: `cancelled`; asked again first (a needed answer left blank, a cancel declined): `FillRequest` (speculative) |
| `complete-request-cancelled-asked-again` | `cancelled` | `CompleteRequest` sends `cancelled`, declined; asked again first (a needed answer left blank, a cancel declined): `ReturnRequest` (speculative) |

Notes:
- no writer of newHire before it is read
- no writer of jobRole before it is read
- no writer of hireTeam before it is read
- no writer of startDate before it is read
- no writer of laptop before it is read
- no writer of buddy before it is read

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `whoCancels` | Who cancels the onboarding when the offer is withdrawn before day one? | People Ops. The text does not name who cancels; this is practice, not text: People Ops owns the process and records a withdrawn offer. | fact | Onboarding.cancel (role people ops) and the offerWithdrawn answers of its forms |
| `teamDeclines` | What happens when a team, or someone it asks (the manager on the laptop, People Ops on the contract), turns the work down before the deadline? | The team counts as not confirmed and it is escalated to the Head of People, because the escalation exists so that a start date never rests on work that is not going to be done, and the Head of People can move the date or cancel. | assume | TeamPreparation: workDeclined ends refused; Onboarding/Prepare teamUnconfirmed goes to Escalate and DecideDate |
| `movedDate` | When the start date is moved, do the teams that already confirmed confirm again? | No, only the unconfirmed teams go on. 'The process continues with the new date', so confirmations already given stand and nothing restarts. | fact | Onboarding/Prepare: skipIf spares confirmed teams; settled/<unit>.md (KeepLaptop, KeepContract) keeps what was settled |
| `reviewDeclined` | What happens when the manager turns the review of the welcome email down? | The email goes out as it stands and the manager is told, matching how the text handles a review that does not end in approval ('People Ops sends it as it stands and tells the manager'); a declined review is no reason to cancel a hire. | assume | Onboarding/ReviewEmail: reviewDeclined goes to TellManager, then the email is sent |
| `buddyUnavailable` | What happens when the buddy cannot meet the new hire on day one? | People Ops assigns another buddy, because the point of step 5 is that someone meets the new hire on day one, and People Ops already assigns a buddy when none is named. | assume | Onboarding/MeetBuddy: buddyUnavailable goes to ReplaceBuddy, then back to MeetBuddy |
| `noSurvey` | How does the onboarding end when the new hire turns the survey down or a needed follow-up is not held? | It ends complete without them, with the missing survey or follow-up noted on the record. The text provides for cancellation only when the offer is withdrawn 'at any point before day one', so someone who has already started cannot have their onboarding cancelled. This departs from 'complete when the survey is in' only where the survey or follow-up will never happen. | assume | Onboarding/AnswerSurvey surveyDeclined and FollowUp followUpDeclined go to RecordClose, which notes what is missing, then completed |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- The buddy's form goes to the role buddy and names the person in its message.: The model addresses roles, not the one person named in the request. (source: "the buddy (named by the manager in the request)")
- After the start date moves, an unconfirmed team's open form is put to it again, with the laptop picked and the contract given so far.: A child process that stopped at the deadline cannot be resumed where it was. (source: "the process continues with the new date")
- IT's next try opens one day after the manager chose to wait; on a weekend it stays open for IT until the working day.: A rule cannot read the clock, so the next working day after an answer cannot be computed. (source: "waiting means IT tries again the next working day")

## Assumptions and ambiguities

- Working days are Monday to Friday, public holidays not counted out; the start date is itself a working day, and dates are read in UTC.: The source names no calendar. (source: "three working days before the start date")
- The first week ends on the Friday of the week of the start date, at 15:00.: The source gives no day or time. (source: "At the end of the week")
- The manager may attach the signed contract file and name the buddy in the request; neither makes the request incomplete.: The source lists five required fields, and says what happens when the contract or the buddy is absent. (source: "if it is not attached")
- People Ops assigns a missing buddy before day one, once the welcome email is out.: The buddy must be known to meet the new hire on day one. (source: "If no buddy was named, People Ops assigns one from the team")
- The manager is told that the email goes out as it stands when the rounds are spent, before the sending date.: The email may wait for its date; telling the manager need not. (source: "sends it as it stands and tells the manager")
- A manager who gives up the request ends the onboarding cancelled.: Without a request nothing can go on, and cancelled is the source's only other end. (source: "The hiring manager fills in the onboarding request")
- People Ops is asked again when it names no other buddy on day one.: Someone must meet the new hire, and the onboarding can no longer be cancelled. (source: "meets the new hire")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 2606 lines of JSON; 2 process(es), 35 leaves (0 agent), 42 states with composites;
- library: 50 generated files, 14847 lines; 42 generated paths.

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
  Note over Onboarding: Request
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
  Note over Onboarding: again: CompleteRequest —requestCompleted→ CheckRequest
  Onboarding->>role_people_ops: Prepare: asks withdrawPrepare
  role_people_ops-->>Onboarding: answers withdrawPrepare
  Shared-->>Onboarding: Prepare reads confirmations/*.md
  Shared-->>Onboarding: Prepare reads settled/it.md
  Shared-->>Onboarding: Prepare reads settled/payroll.md
  loop each item of ["it", "facilities", "payroll"]
    Onboarding->>+TeamPreparation: Prepare spawns TeamPreparation (unit, newHire, jobRole, hireTeam, startDate, laptopChoice, attachedContract, confirmBy, settledContract)
      Note over TeamPreparation: Laptop
      TeamPreparation->>role_it: OrderLaptop: asks orderLaptop
      role_it-->>TeamPreparation: answers orderLaptop
      TeamPreparation->>role_hiring_manager: ChooseLaptop: asks chooseLaptop
      role_hiring_manager-->>TeamPreparation: answers chooseLaptop
      TeamPreparation->>Shared: KeepLaptop writes settled/*.md
      Note over TeamPreparation: again: KeepLaptop —laptopKept→ OrderLaptop
      Note over TeamPreparation: again: AwaitStock —nextDay→ OrderLaptop
      TeamPreparation->>role_facilities: PrepareDesk: asks prepareDesk
      role_facilities-->>TeamPreparation: answers prepareDesk
      Note over TeamPreparation: Contract
      TeamPreparation->>role_payroll: RegisterContract: asks registerContract
      role_payroll-->>TeamPreparation: answers registerContract
      TeamPreparation->>role_people_ops: GiveContract: asks giveContract
      role_people_ops-->>TeamPreparation: answers giveContract
      TeamPreparation->>Shared: KeepContract writes settled/*.md
      Note over TeamPreparation: again: KeepContract —contractKept→ RegisterContract
      TeamPreparation->>Shared: Publish writes confirmations/*.md
      Note over TeamPreparation: again: PrepareDesk —deskConfirmed→ Publish
      Note over TeamPreparation: again: Contract —contractRegistered→ Publish
    TeamPreparation-->>-Onboarding: refused | unconfirmed | confirmed (Prepare joins)
  end
  Note over Onboarding: Email
  Onboarding->>role_people_ops: WriteEmail: asks writeEmail
  role_people_ops-->>Onboarding: answers writeEmail
  Shared-->>Onboarding: ComposeEmail reads confirmations/facilities.md
  Onboarding->>role_hiring_manager: ReviewEmail: asks reviewEmail
  role_hiring_manager-->>Onboarding: answers reviewEmail
  Onboarding->>role_people_ops: ReviewEmail: asks withdrawReviewEmail
  role_people_ops-->>Onboarding: answers withdrawReviewEmail
  Note over Onboarding: again: ReviewEmail —changesAsked→ WriteEmail
  Shared-->>Onboarding: Escalate reads confirmations/*.md
  Onboarding->>role_people_ops: AwaitEmailDate: asks withdrawAwaitEmailDate
  role_people_ops-->>Onboarding: answers withdrawAwaitEmailDate
  Onboarding->>role_head_of_people: DecideDate: asks decideDate
  role_head_of_people-->>Onboarding: answers decideDate
  Onboarding->>role_people_ops: DecideDate: asks withdrawDecideDate
  role_people_ops-->>Onboarding: answers withdrawDecideDate
  Onboarding->>role_people_ops: SendEmail: asks sendEmail
  role_people_ops-->>Onboarding: answers sendEmail
  Onboarding->>role_people_ops: AwaitDayOne: asks withdrawAwaitDayOne
  role_people_ops-->>Onboarding: answers withdrawAwaitDayOne
  Onboarding->>role_people_ops: AssignBuddy: asks assignBuddy
  role_people_ops-->>Onboarding: answers assignBuddy
  Onboarding->>role_buddy: MeetBuddy: asks meetBuddy
  role_buddy-->>Onboarding: answers meetBuddy
  Onboarding->>role_people_ops: ReplaceBuddy: asks replaceBuddy
  role_people_ops-->>Onboarding: answers replaceBuddy
  Note over Onboarding: Survey
  Onboarding->>role_new_hire: AnswerSurvey: asks answerSurvey
  role_new_hire-->>Onboarding: answers answerSurvey
  Onboarding->>role_people_ops: FollowUp: asks followUp
  role_people_ops-->>Onboarding: answers followUp
  Note over Onboarding: again: Email —reviewDeclined→ TellManager
  Note over Onboarding: again: TellManager —managerTold→ AwaitEmailDate
  Note over Onboarding: again: DecideDate —dateMoved→ Schedule
  Note over Onboarding: again: AssignBuddy —buddyAssigned→ AwaitDayOne
  Note over Onboarding: again: ReplaceBuddy —buddyReplaced→ MeetBuddy
  Note over Onboarding: again: Survey —wellRated→ RecordClose
  Note over Onboarding: again: Survey —followUpHeld→ RecordClose
  Note over Onboarding: again: Survey —followUpDeclined→ RecordClose
```

