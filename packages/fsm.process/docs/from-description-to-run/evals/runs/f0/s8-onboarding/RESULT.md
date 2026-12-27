# RESULT

**Unverified**: 2 process(es) compiled by the Formalize3 compiler from `model.json` (2589 lines) into 45 files (13115 lines). 33 generated path(s) pass; 4 finding(s) below. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Onboarding, Preparation
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Onboarding 58 pairs, 24 covering routes; Preparation 29 pairs, 16 covering routes; 7 ms)
cases: ok (31 table leaves, 12555 cases, 36 from cases.json; 515 ms)
  paths-needed: 33 crossings, 30 covered, 3 no path checks; keep 1 of 36 paths: preparation-register-contract-not-confirmed-elsewhere
  NEEDED      Onboarding: parameter laptop of Preparation (Prepare → Preparation/Assign): no path checks it where it is used
  NEEDED      Onboarding: parameter contractFile of Preparation (Prepare → Preparation/CheckContract): no path checks it where it is used
  NEEDED      Onboarding: parameter contractStatus of Preparation (Prepare → Preparation/CheckContract): no path checks it where it is used
  branches: 11 decision branches, 10 taken by a path
  BRANCH      Preparation/CheckContract:contractMissing: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
PASS       assign-buddy-buddy-assigned (completed)
PASS       await-send-day-cancelled (cancelled)
PASS       cancelled (cancelled)
PASS       closed-incomplete (closedIncomplete)
PASS       complete-request-cancelled (cancelled)
PASS       complete-request-requested-once (completed)
PASS       complete-request-requested-sets (completed)
PASS       completed (completed)
PASS       email-rounds-bound (completed)
PASS       email-rounds-twice (cancelled)
PASS       escalation-cancelled-2 (cancelled)
PASS       escalation-cancelled (cancelled)
PASS       escalation-date-moved (completed)
PASS       fill-request-cancelled (cancelled)
PASS       fill-request-requested-sets (completed)
PASS       follow-up-closed-incomplete-2 (closedIncomplete)
PASS       follow-up-closed-incomplete (closedIncomplete)
PASS       follow-up-follow-up-rescheduled (completed)
PASS       meet-new-hire-buddy-unavailable (completed)
NOT ENDED  preparation-choose-laptop-not-confirmed-elsewhere (expected completed; it waits on a form: form withdrawPrepare (root/Prepare/withdrawPrepare) is open and the path has no answer left for it;form chooseLaptop (root.1/ChooseLaptop/chooseLaptop) is open and the path has no answer left for it)
    status: running
    root: Onboarding/Prepare (running, Onboarding)
      open: root/Prepare/withdrawPrepare  Cancel the onboarding if the offer is withdrawn.
    root.1: Preparation/ChooseLaptop (running, Preparation)
      open: root.1/ChooseLaptop/chooseLaptop  IT says that the Mac laptop for Ada Moreau is out of stock. Take the other model (Linux), or wait?
    root.2: - (completed, Preparation)
    root.3: - (completed, Preparation)
PASS       preparation-choose-laptop-other-picked-twice (completed)
PASS       preparation-choose-laptop-refused-elsewhere (completed)
PASS       preparation-choose-laptop-wait-picked (completed)
NOT ENDED  preparation-equip-not-confirmed-elsewhere (expected completed; it waits on a form: form withdrawPrepare (root/Prepare/withdrawPrepare) is open and the path has no answer left for it)
    status: running
    root: Onboarding/Prepare (running, Onboarding)
      open: root/Prepare/withdrawPrepare  Cancel the onboarding if the offer is withdrawn.
    root.1: Preparation/Equip (running, Preparation)
      open: root.1/Equip/equip  Ada Moreau (Backend engineer, Billing) starts on 2027-03-01. Order a Mac laptop and create the accounts: email, chat and code hosting. Confirm with the laptop's asset tag, or say that the laptop is out of stock.
    root.2: - (completed, Preparation)
    root.3: - (completed, Preparation)
NOT ENDED  preparation-prepare-desk-not-confirmed-elsewhere (expected completed; it waits on a form: form withdrawPrepare (root/Prepare/withdrawPrepare) is open and the path has no answer left for it)
    status: running
    root: Onboarding/Prepare (running, Onboarding)
      open: root/Prepare/withdrawPrepare  Cancel the onboarding if the offer is withdrawn.
    root.1: - (completed, Preparation)
    root.2: Preparation/PrepareDesk (running, Preparation)
      open: root.2/PrepareDesk/prepareDesk  Ada Moreau joins the Billing team on 2027-03-01. Prepare the badge and the desk, then confirm with the desk number.
    root.3: - (completed, Preparation)
PASS       preparation-prepare-desk-refused-elsewhere (completed)
NOT ENDED  preparation-register-contract-not-confirmed-elsewhere (expected completed; it waits on a form: form withdrawPrepare (root/Prepare/withdrawPrepare) is open and the path has no answer left for it)
    status: running
    root: Onboarding/Prepare (running, Onboarding)
      open: root/Prepare/withdrawPrepare  Cancel the onboarding if the offer is withdrawn.
    root.1: - (completed, Preparation)
    root.2: - (completed, Preparation)
    root.3: Preparation/Contract/RegisterContract (running, Preparation)
      open: root.3/RegisterContract/registerContract  Register the contract of Ada Moreau, starting 2027-03-01, from contracts/ada-moreau.pdf. Then confirm.
PASS       preparation-register-contract-refused-elsewhere (completed)
PASS       prepare-cancelled (cancelled)
PASS       remind-new-hire-closed-incomplete-2 (closedIncomplete)
PASS       remind-new-hire-closed-incomplete (closedIncomplete)
PASS       remind-new-hire-reminded (completed)
PASS       review-email-changes-asked (completed)
PASS       revise-email-cancelled (cancelled)
PASS       send-email-cancelled (cancelled)
PASS       write-email-cancelled (cancelled)
  unproved  Onboarding: 17 of 58 pair(s) no path's trace takes, each on a covering route: FillRequest:reask, CompleteRequest:reask, Prepare:childFailed, WelcomeEmail/WriteEmail:reask, Escalation:reask, WelcomeEmail/ReviewEmail:reviewOverdue, WelcomeEmail/ReviewEmail:cancelled, WelcomeEmail/ReviewEmail:reask, WelcomeEmail/ReviseEmail:reask, TellNoAnswer:managerTold, SendEmail:reask, AwaitDayOne:cancelled …
  unproved  Preparation: 11 of 29 pair(s) no path's trace takes, each on a covering route: Equip:notConfirmed, Equip:reask, PrepareDesk:notConfirmed, PrepareDesk:reask, ChooseLaptop:notConfirmed, ChooseLaptop:reask, Contract/RegisterContract:notConfirmed, Contract/RegisterContract:reask, Contract/GiveContract:refused, Contract/GiveContract:notConfirmed, Contract/GiveContract:reask
(the paths a deadline ends, the timers shortened:)
PASS       tell-no-answer-manager-told (completed)
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
PHASE   Onboarding/FirstWeek: dissolved into its parent: it shares 2 cell(s) inside while 6 cross it (a composite groups states that share cells)
EVENT   Onboarding/CheckRating: goodRating → the end completed: sent as completed
EVENT   Onboarding/FollowUp: followUpHeld → the end completed: sent as completed
PHASE   Preparation/Laptop: dissolved into its parent: its steps share no cell of their own (2 cross it) (a composite groups states that share cells)
EVENT   Preparation/Equip: partRefused → the end refused: sent as refused
EVENT   Preparation/Equip: deadlinePassed → the end notConfirmed: sent as notConfirmed
EVENT   Preparation/ChooseLaptop: choiceRefused → the end refused: sent as refused
EVENT   Preparation/ChooseLaptop: deadlinePassed → the end notConfirmed: sent as notConfirmed
EVENT   Preparation/PrepareDesk: partRefused → the end refused: sent as refused
EVENT   Preparation/PrepareDesk: deadlinePassed → the end notConfirmed: sent as notConfirmed
EVENT   Preparation/GiveContract: contractRefused → the end refused: sent as refused
EVENT   Preparation/GiveContract: deadlinePassed → the end notConfirmed: sent as notConfirmed
EVENT   Preparation/RegisterContract: partRefused → the end refused: sent as refused
EVENT   Preparation/RegisterContract: deadlinePassed → the end notConfirmed: sent as notConfirmed
```

## Findings

- writer `path:preparation-choose-laptop-not-confirmed-elsewhere`: expected completed; it waits on a form: form withdrawPrepare (root/Prepare/withdrawPrepare) is open and the path has no answer left for it;form chooseLaptop (root.1/ChooseLaptop/chooseLaptop) is open and the path has no answer left for it (this path: one Preparation: `ChooseLaptop` sends `notConfirmed`, on the route of `escalation-date-moved`)
- writer `path:preparation-equip-not-confirmed-elsewhere`: expected completed; it waits on a form: form withdrawPrepare (root/Prepare/withdrawPrepare) is open and the path has no answer left for it (this path: one Preparation: `Equip` sends `notConfirmed`, on the route of `escalation-date-moved`)
- writer `path:preparation-prepare-desk-not-confirmed-elsewhere`: expected completed; it waits on a form: form withdrawPrepare (root/Prepare/withdrawPrepare) is open and the path has no answer left for it (this path: one Preparation: `PrepareDesk` sends `notConfirmed`, on the route of `escalation-date-moved`)
- writer `path:preparation-register-contract-not-confirmed-elsewhere`: expected completed; it waits on a form: form withdrawPrepare (root/Prepare/withdrawPrepare) is open and the path has no answer left for it (this path: one Preparation: `RegisterContract` sends `notConfirmed`, on the route of `escalation-date-moved`)
- owner `wait-untimed:Onboarding/SendEmail.deadline`: the source asks SendEmail to wait ("working days before"): until when, and what happens then? The model has no timer here

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `completed` | `completed` | the shortest route to the end `completed` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `closed-incomplete` | `closedIncomplete` | the shortest route to the end `closedIncomplete` |
| `email-rounds-bound` | `completed` | loop `emailRounds` taken 2 time(s), then `roundsSpent` |
| `complete-request-requested-once` | `completed` | `CompleteRequest` sends `requested` back to `CheckRequest` once |
| `escalation-date-moved` | `completed` | `Escalation` sends `dateMoved` back to `CheckRequest` twice, the second round with the same answers |
| `tell-no-answer-manager-told` | `completed` | `TellNoAnswer` sends `managerTold` back to `AwaitSendDay` once |
| `assign-buddy-buddy-assigned` | `completed` | `AssignBuddy` sends `buddyAssigned` back to `MeetNewHire` once |
| `remind-new-hire-reminded` | `completed` | `RemindNewHire` sends `reminded` back to `Survey` twice, the second round with the same answers |
| `follow-up-follow-up-rescheduled` | `completed` | `FollowUp` sends `followUpRescheduled` back to `FollowUp` twice, the second round with the same answers |
| `fill-request-cancelled` | `cancelled` | `FillRequest` is cancelled: `cancelled` |
| `prepare-cancelled` | `cancelled` | `Prepare` is cancelled: `cancelled` (speculative) |
| `await-send-day-cancelled` | `cancelled` | `AwaitSendDay` is cancelled: `cancelled` |
| `complete-request-cancelled` | `cancelled` | `CompleteRequest` sends `cancelled`, declined |
| `escalation-cancelled` | `cancelled` | `Escalation` sends `cancelled` |
| `escalation-cancelled-2` | `cancelled` | `Escalation` sends `cancelled`, declined |
| `write-email-cancelled` | `cancelled` | `WriteEmail` sends `cancelled`, declined |
| `review-email-changes-asked` | `completed` | `ReviewEmail` sends `changesAsked`, declined |
| `revise-email-cancelled` | `cancelled` | `ReviseEmail` sends `cancelled`, declined |
| `send-email-cancelled` | `cancelled` | `SendEmail` sends `cancelled`, declined |
| `meet-new-hire-buddy-unavailable` | `completed` | `MeetNewHire` sends `buddyUnavailable`, declined |
| `remind-new-hire-closed-incomplete` | `closedIncomplete` | `RemindNewHire` sends `closedIncomplete` |
| `remind-new-hire-closed-incomplete-2` | `closedIncomplete` | `RemindNewHire` sends `closedIncomplete`, declined |
| `follow-up-closed-incomplete` | `closedIncomplete` | `FollowUp` sends `closedIncomplete` |
| `follow-up-closed-incomplete-2` | `closedIncomplete` | `FollowUp` sends `closedIncomplete`, declined |
| `fill-request-requested-sets` | `completed` | `FillRequest` sets `newHire` by the then side of `has(answer.newHire)`, `jobRole` by the then side of `has(answer.jobRole)`, `team` by the then side of `has(answer.team)`, `startDate` by the then side of `has(answer.startDate)` and 2 more |
| `complete-request-requested-sets` | `completed` | `CompleteRequest` sets `newHire` by the then side of `has(answer.newHire)`, `jobRole` by the then side of `has(answer.jobRole)`, `team` by the then side of `has(answer.team)`, `startDate` by the then side of `has(answer.startDate)` and 2 more |
| `email-rounds-twice` | `cancelled` | loop `emailRounds` taken twice, then left before its bound |
| `preparation-choose-laptop-other-picked-twice` | `completed` | one Preparation: `ChooseLaptop` sends `otherPicked` back to `Equip` twice, on the route of `completed` |
| `preparation-equip-not-confirmed-elsewhere` | `completed` | one Preparation: `Equip` sends `notConfirmed`, on the route of `escalation-date-moved` |
| `preparation-choose-laptop-wait-picked` | `completed` | one Preparation: `ChooseLaptop` sends `waitPicked`, on the route of `completed` |
| `preparation-choose-laptop-refused-elsewhere` | `completed` | one Preparation: `ChooseLaptop` sends `refused`, on the route of `escalation-date-moved` |
| `preparation-choose-laptop-not-confirmed-elsewhere` | `completed` | one Preparation: `ChooseLaptop` sends `notConfirmed`, on the route of `escalation-date-moved` |
| `preparation-prepare-desk-refused-elsewhere` | `completed` | one Preparation: `PrepareDesk` sends `refused`, on the route of `escalation-date-moved` |
| `preparation-prepare-desk-not-confirmed-elsewhere` | `completed` | one Preparation: `PrepareDesk` sends `notConfirmed`, on the route of `escalation-date-moved` |
| `preparation-register-contract-refused-elsewhere` | `completed` | one Preparation: `RegisterContract` sends `refused`, on the route of `escalation-date-moved` |
| `preparation-register-contract-not-confirmed-elsewhere` | `completed` | one Preparation: `RegisterContract` sends `notConfirmed`, on the route of `escalation-date-moved` |

Notes:
- no writer of startDay before it is read
- path check-request-incomplete-arm-2 dropped: not realizable by the generated data (CheckRequest sends complete, not incomplete)
- path preparation-give-contract-refused dropped: not realizable by the generated data (Prepare: Preparation never sends GiveContract:refused)
- path preparation-give-contract-refused-elsewhere dropped: not realizable by the generated data (Prepare: Preparation never sends GiveContract:refused)
- path preparation-give-contract-not-confirmed dropped: not realizable by the generated data (Prepare: Preparation never sends GiveContract:notConfirmed)
- path preparation-give-contract-not-confirmed-elsewhere dropped: not realizable by the generated data (Prepare: Preparation never sends GiveContract:notConfirmed)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `withdrawal` | Who records that the offer is withdrawn, and so cancels the onboarding? | People Ops records the withdrawal and cancels the onboarding, whoever first hears of it. The text does not name a recorder; this is practice, as People Ops owns the process. | fact | Onboarding.cancel: role people ops, end cancelled, allowed until BuddyNamed, the first step of day one. |
| `wait-untimed:Onboarding/SendEmail.deadline` | the source asks SendEmail to wait ("working days before"): until when, and what happens then? The model has no timer here | Wait until three working days before the start date (the current date, if it was moved), then send the welcome email. The text says: "The welcome email goes out three working days before the start date." The rest is practice, not text: if that day has already passed, send as soon as the email is ready. If the manager has not answered the review by that day, People Ops sends it as it stands and tells the manager. | assume | AwaitSendDay waits until emailAt just before SendEmail, and a time already past fires at once; CheckRequest counts emailAt again from a moved start date. ReviewEmail has a deadline at emailAt: reviewOverdue goes to TellNoAnswer, which tells the manager, then the email is sent as it stands. |
| `team-refuses` | What happens when a team says before the deadline that it cannot do its part? | It counts as not confirmed and goes to the Head of People, who moves the start date or cancels. This fits the text's only route for a team that has not delivered ("If any of the three teams has not confirmed five working days before the start date, People Ops escalates to the Head of People"). People Ops may raise it early, but no separate path is needed. | assume | A declined form in Preparation ends refused, a passed deadline ends notConfirmed; Prepare's teamMissing takes both to Escalation, where the Head of People moves the date or cancels. |
| `moved-date` | When the Head of People moves the start date, do the teams that already confirmed confirm again? | No, only the teams that had not confirmed. The text says "the process continues with the new date", not that it restarts, and an ordered laptop, prepared desk and registered contract remain valid. The welcome email must use the new date, and both deadlines are counted from it. | assume | Prepare.skipIf spares the teams whose confirmation is in the shared data; Escalation's dateMoved goes through CheckRequest, which counts confirmBy and emailAt from the new date, and ComposeEmail writes the new startDate (as built). |
| `buddy-unavailable` | What happens when the named buddy cannot meet the new hire? | People Ops assigns another buddy from the team, because this follows the existing fallback ("If no buddy was named, People Ops assigns one from the team") and does not leave day one waiting on the manager. | assume | MeetNewHire's buddyUnavailable goes to AssignBuddy (as built). |
| `no-survey` | How does the onboarding end when the new hire refuses the survey, or the follow-up is not held? | Neither option as worded. The onboarding is not cancelled, since cancellation is for an offer withdrawn before day one and this person has started. It is also not complete, since it "is complete when the survey is in and, if needed, the follow-up is held". It stays open while People Ops reminds the new hire or reschedules the follow-up. If the workflow must have an end for this case, close it as "closed incomplete", distinct from both cancelled and complete. | assume | Survey's surveyRefused goes to RemindNewHire, which opens the survey again; FollowUp's followUpRescheduled keeps the follow-up open; both can close at the new end closedIncomplete, distinct from cancelled and completed. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- IT tries again one day after the manager chose to wait, not strictly on the next working day: A wait of a duration cannot skip a weekend. The order opened on a Saturday stays open until IT answers it on the next working day. A wait under way at the confirmation deadline ends first, so that escalation can come up to a day late. (source: "waiting means IT tries again the next working day")
- A team that had not confirmed when the start date moved starts its part again, from the request: A stopped child process cannot be resumed: IT sees the laptop first chosen, and People Ops is asked again for a contract that was not on the request. (source: "the process continues with the new date")
- The buddy's form is addressed to the buddy role, with the buddy's name in its message: A form can be addressed to a role, not to the person a cell names. (source: "the buddy (named by the manager in the request) meets the new hire")

## Assumptions and ambiguities

- A rule finds what the request misses and returns it with the note, on People Ops' behalf: Finding an empty field needs no judgment, and the manager gets the note at once. (source: "People Ops returns the request with a note saying what is missing")
- The escalation opens by itself, on People Ops' behalf, as the Head of People's form naming the teams that have not confirmed: The deadline and the missing teams are known from the data. (source: "People Ops escalates to the Head of People")
- Working days are Monday to Friday, without public holidays: The source gives no calendar. (source: "five working days before the start date")
- The confirmation deadline, the sending of the email and day one fall at 09:00 UTC, and the end of the week is the Friday of the start date's week at 15:00 UTC: The source gives days, not times. (source: "At the end of the week")
- The signed contract may be attached to the onboarding request, as an optional field: The source says that it may be attached, not where; the fields it requires on the request do not include it. (source: "if it is not attached, Payroll asks People Ops for it")
- The manager may leave the buddy out, and the request is still complete: The source has People Ops assign a buddy when none was named. (source: "If no buddy was named")
- People Ops sends the welcome email by hand and confirms it: The source names no mail system. (source: "The welcome email goes out")
- A survey nobody answers stays open; the reminder step opens when the new hire declines it: The owner keeps the onboarding open while People Ops reminds, and gives no time after which silence counts as a refusal. (source: "the new hire answers a short survey")
- People Ops closes the onboarding incomplete when it assigns no buddy on day one: The owner's answer no-survey keeps cancellation for an offer withdrawn before day one. (source: "People Ops assigns one from the team")
- The request asks outright whether a buddy is named and whether the contract is attached, and lets the laptop choice be undecided: Each of these routes the process, so the manager's answer states it instead of leaving a field blank. (source: "fills in the onboarding request")
- A start date that is not written yyyy-mm-dd counts as missing, and the request goes back to the manager: The deadlines cannot be counted from it. This also holds for a new date the Head of People gives. (source: "If any of these is missing, People Ops returns the request")

## Out of scope

- Starting one run per new employee: Each run onboards one new hire, from a signed offer. Whoever uses the checklist starts a run for each. (source: "Use this checklist for every new employee from the signed offer")

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 2589 lines of JSON; 2 process(es), 31 leaves (0 agent), 35 states with composites;
- library: 45 generated files, 13115 lines; 37 generated paths.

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
  Onboarding->>role_hiring_manager: FillRequest: asks fillRequest
  role_hiring_manager-->>Onboarding: answers fillRequest
  Onboarding->>role_people_ops: FillRequest: asks withdrawFillRequest
  role_people_ops-->>Onboarding: answers withdrawFillRequest
  Onboarding->>role_hiring_manager: CompleteRequest: asks completeRequest
  role_hiring_manager-->>Onboarding: answers completeRequest
  Onboarding->>role_people_ops: CompleteRequest: asks withdrawCompleteRequest
  role_people_ops-->>Onboarding: answers withdrawCompleteRequest
  Onboarding->>role_people_ops: Prepare: asks withdrawPrepare
  role_people_ops-->>Onboarding: answers withdrawPrepare
  Shared-->>Onboarding: Prepare reads confirmations/*.md
  Shared-->>Onboarding: Prepare reads confirmations/facilities.md
  Shared-->>Onboarding: Prepare reads confirmations/it.md
  Shared-->>Onboarding: Prepare reads confirmations/payroll.md
  loop each item of ["it", "facilities", "payroll"]
    Onboarding->>+Preparation: Prepare spawns Preparation (preparer, newHire, jobRole, team, startDate, laptop, contractFile, confirmBy, contractStatus)
      Preparation->>role_it: Equip: asks equip
      role_it-->>Preparation: answers equip
      Preparation->>role_facilities: PrepareDesk: asks prepareDesk
      role_facilities-->>Preparation: answers prepareDesk
      Note over Preparation: Contract
      Preparation->>role_payroll: RegisterContract: asks registerContract
      role_payroll-->>Preparation: answers registerContract
      Preparation->>role_people_ops: GiveContract: asks giveContract
      role_people_ops-->>Preparation: answers giveContract
      Note over Preparation: again: GiveContract —contractGiven→ RegisterContract
      Preparation->>Shared: Confirm writes confirmations/*.md
      Preparation->>role_hiring_manager: ChooseLaptop: asks chooseLaptop
      role_hiring_manager-->>Preparation: answers chooseLaptop
      Note over Preparation: again: PrepareDesk —partDone→ Confirm
      Note over Preparation: again: Contract —partDone→ Confirm
      Note over Preparation: again: ChooseLaptop —otherPicked→ Equip
      Note over Preparation: again: AwaitStock —nextDayCame→ Equip
    Preparation-->>-Onboarding: refused | notConfirmed | confirmed (Prepare joins)
  end
  Note over Onboarding: WelcomeEmail
  Onboarding->>role_people_ops: WriteEmail: asks writeEmail
  role_people_ops-->>Onboarding: answers writeEmail
  Shared-->>Onboarding: ComposeEmail reads confirmations/facilities.md
  Onboarding->>role_hiring_manager: ReviewEmail: asks reviewEmail
  role_hiring_manager-->>Onboarding: answers reviewEmail
  Onboarding->>role_people_ops: ReviewEmail: asks withdrawReviewEmail
  role_people_ops-->>Onboarding: answers withdrawReviewEmail
  Onboarding->>role_people_ops: ReviseEmail: asks reviseEmail
  role_people_ops-->>Onboarding: answers reviseEmail
  Note over Onboarding: again: ReviseEmail —revised→ ComposeEmail
  Onboarding->>role_head_of_people: Escalation: asks escalation
  role_head_of_people-->>Onboarding: answers escalation
  Onboarding->>role_people_ops: Escalation: asks withdrawEscalation
  role_people_ops-->>Onboarding: answers withdrawEscalation
  Onboarding->>role_people_ops: AwaitSendDay: asks withdrawAwaitSendDay
  role_people_ops-->>Onboarding: answers withdrawAwaitSendDay
  Onboarding->>role_people_ops: SendEmail: asks sendEmail
  role_people_ops-->>Onboarding: answers sendEmail
  Onboarding->>role_people_ops: AwaitDayOne: asks withdrawAwaitDayOne
  role_people_ops-->>Onboarding: answers withdrawAwaitDayOne
  Onboarding->>role_buddy: MeetNewHire: asks meetNewHire
  role_buddy-->>Onboarding: answers meetNewHire
  Onboarding->>role_people_ops: AssignBuddy: asks assignBuddy
  role_people_ops-->>Onboarding: answers assignBuddy
  Onboarding->>role_new_hire: Survey: asks survey
  role_new_hire-->>Onboarding: answers survey
  Onboarding->>role_people_ops: RemindNewHire: asks remindNewHire
  role_people_ops-->>Onboarding: answers remindNewHire
  Onboarding->>role_people_ops: FollowUp: asks followUp
  role_people_ops-->>Onboarding: answers followUp
  Note over Onboarding: again: CompleteRequest —requested→ CheckRequest
  Note over Onboarding: again: Escalation —dateMoved→ CheckRequest
  Note over Onboarding: again: TellManager —managerTold→ AwaitSendDay
  Note over Onboarding: again: TellNoAnswer —managerTold→ AwaitSendDay
  Note over Onboarding: again: MeetNewHire —buddyUnavailable→ AssignBuddy
  Note over Onboarding: again: AssignBuddy —buddyAssigned→ MeetNewHire
  Note over Onboarding: again: RemindNewHire —reminded→ Survey
```

