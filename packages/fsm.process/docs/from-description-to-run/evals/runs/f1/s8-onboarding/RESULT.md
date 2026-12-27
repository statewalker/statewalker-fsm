# RESULT

Verified: 2 process(es) compiled by the Formalize3 compiler from `model.json` (2874 lines) into 46 files (14998 lines). 38 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Onboarding, Preparation
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Onboarding 65 pairs, 24 covering routes; Preparation 29 pairs, 16 covering routes; 8 ms)
cases: ok (35 table leaves, 11429 cases, 34 from cases.json; 573 ms)
  paths-needed: 34 crossings, 32 covered, 2 no path checks; keep 2 of 33 paths: complete-request-cancelled, preparation-register-contract-payroll-cannot-elsewhere
  NEEDED      Onboarding: parameter laptop of Preparation (Prepare → Preparation/PickTeam): no path checks it where it is used
  NEEDED      Onboarding: parameter signedContract of Preparation (Prepare → Preparation/PickTeam): no path checks it where it is used
  branches: 9 decision branches, 9 taken by a path
PASS       assign-buddy-assigned (complete)
PASS       assign-buddy-cancelled (cancelled)
PASS       cancelled (cancelled)
PASS       change-rounds-bound (complete)
PASS       change-rounds-twice (cancelled)
PASS       complete-request-cancelled (cancelled)
PASS       complete-request-completed-sets (complete)
PASS       complete-request-completed (complete)
PASS       complete-request-request-left (complete)
PASS       complete (complete)
PASS       escalate-cancelled-2 (cancelled)
PASS       escalate-cancelled (cancelled)
PASS       fill-request-request-left (complete)
PASS       follow-up-not-held (complete)
PASS       preparation-attach-contract-contract-given-twice (complete)
PASS       preparation-attach-contract-file-open-twice (complete)
PASS       preparation-choose-laptop-choice-open-twice (complete)
PASS       preparation-choose-laptop-other-picked-twice (complete)
PASS       preparation-choose-laptop-wait-picked (complete)
PASS       preparation-prepare-desk-facilities-cannot-elsewhere (complete)
PASS       preparation-register-contract-payroll-cannot-elsewhere (complete)
PASS       prepare-cancelled (cancelled)
PASS       replace-buddy-buddy-open (complete)
PASS       replace-buddy-buddy-replaced (complete)
PASS       return-request-cancelled (cancelled)
PASS       review-email-review-left (complete)
PASS       send-email-cancelled (cancelled)
PASS       settle-survey-survey-asked-again (complete)
PASS       settle-survey-survey-open (complete)
PASS       take-over-request-cancelled (cancelled)
PASS       tell-new-date-teams-told (complete)
PASS       wait-to-send-cancelled (cancelled)
PASS       write-email-cancelled (cancelled)
AMBIGUOUS  complete: its checks also pass on preparation-attach-contract-contract-given-twice, preparation-attach-contract-file-open-twice (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
  unproved  Onboarding: 15 of 65 pair(s) no path's trace takes, each on a covering route: RequestIntake/TakeOverRequest:reask, RequestIntake/ReturnRequest:reask, Prepare:childFailed, Escalate:reask, WelcomeEmail/WriteEmail:reask, WelcomeEmail/ReviewEmail:cancelled, WelcomeEmail/ReviewEmail:reask, SendEmail:reask, WaitForDayOne:cancelled, AssignBuddy:reask, MeetNewHire:reask, ReplaceBuddy:reask …
  unproved  Preparation: 10 of 29 pair(s) no path's trace takes, each on a covering route: SetUpEquipment:notConfirmed, SetUpEquipment:reask, PrepareDesk:notConfirmed, PrepareDesk:reask, RegisterContract:notConfirmed, RegisterContract:reask, ChooseLaptop:notConfirmed, ChooseLaptop:reask, AttachContract:notConfirmed, AttachContract:reask
(the paths a deadline ends, the timers shortened:)
PASS       preparation-attach-contract-not-confirmed-elsewhere (complete)
PASS       preparation-choose-laptop-not-confirmed-elsewhere (complete)
PASS       preparation-prepare-desk-not-confirmed-elsewhere (complete)
PASS       preparation-register-contract-not-confirmed-elsewhere (complete)
PASS       preparation-set-up-equipment-not-confirmed-elsewhere (complete)
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Onboarding/Escalate: headCancelled → the end cancelled: sent as cancelled
EVENT   Onboarding/CheckRating: goodRating → the end complete: sent as complete
EVENT   Onboarding/FollowUp: held → the end complete: sent as complete
PHASE   Preparation/Equipment: dissolved into its parent: its steps share no cell of their own (2 cross it) (a composite groups states that share cells)
PHASE   Preparation/Contract: dissolved into its parent: its steps share no cell of their own (2 cross it) (a composite groups states that share cells)
EVENT   Preparation/SetUpEquipment: escalationDue → the end notConfirmed: sent as notConfirmed
EVENT   Preparation/ChooseLaptop: escalationDue → the end notConfirmed: sent as notConfirmed
EVENT   Preparation/PrepareDesk: escalationDue → the end notConfirmed: sent as notConfirmed
EVENT   Preparation/RegisterContract: escalationDue → the end notConfirmed: sent as notConfirmed
EVENT   Preparation/AttachContract: escalationDue → the end notConfirmed: sent as notConfirmed
EVENT   Preparation/WaitForEscalation: escalationCame → the end notConfirmed: sent as notConfirmed
```

## Findings

None is open.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `complete` | `complete` | the shortest route to the end `complete` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `change-rounds-bound` | `complete` | loop `changeRounds` taken 2 time(s), then `roundsSpent` |
| `complete-request-completed` | `complete` | `CompleteRequest` sends `completed` back to `CheckRequest` twice, the second round with the same answers |
| `complete-request-request-left` | `complete` | `CompleteRequest` sends `requestLeft` back to `TakeOverRequest` once |
| `tell-new-date-teams-told` | `complete` | `TellNewDate` sends `teamsTold` back to `RecordRequest` twice, the second round with the same answers |
| `assign-buddy-assigned` | `complete` | `AssignBuddy` sends `assigned` back to `WaitForDayOne` once |
| `replace-buddy-buddy-replaced` | `complete` | `ReplaceBuddy` sends `buddyReplaced` back to `MeetNewHire` twice, the second round with the same answers |
| `replace-buddy-buddy-open` | `complete` | `ReplaceBuddy` sends `buddyOpen` back to `ReplaceBuddy` twice, the second round with the same answers |
| `settle-survey-survey-asked-again` | `complete` | `SettleSurvey` sends `surveyAskedAgain` back to `Survey` twice, the second round with the same answers |
| `settle-survey-survey-open` | `complete` | `SettleSurvey` sends `surveyOpen` back to `SettleSurvey` twice, the second round with the same answers |
| `follow-up-not-held` | `complete` | `FollowUp` sends `notHeld` back to `FollowUp` twice, the second round with the same answers |
| `complete-request-cancelled` | `cancelled` | `CompleteRequest` is cancelled: `cancelled` |
| `prepare-cancelled` | `cancelled` | `Prepare` is cancelled: `cancelled` (speculative) |
| `wait-to-send-cancelled` | `cancelled` | `WaitToSend` is cancelled: `cancelled` |
| `fill-request-request-left` | `complete` | `FillRequest` sends `requestLeft`, declined |
| `return-request-cancelled` | `cancelled` | `ReturnRequest` sends `cancelled`, declined |
| `take-over-request-cancelled` | `cancelled` | `TakeOverRequest` sends `cancelled`, declined |
| `escalate-cancelled` | `cancelled` | `Escalate` sends `cancelled` |
| `escalate-cancelled-2` | `cancelled` | `Escalate` sends `cancelled`, declined |
| `write-email-cancelled` | `cancelled` | `WriteEmail` sends `cancelled`, declined |
| `review-email-review-left` | `complete` | `ReviewEmail` sends `reviewLeft`, declined |
| `send-email-cancelled` | `cancelled` | `SendEmail` sends `cancelled`, declined |
| `assign-buddy-cancelled` | `cancelled` | `AssignBuddy` sends `cancelled`, declined |
| `complete-request-completed-sets` | `complete` | `CompleteRequest` sets `hireName` by the then side of `has(answer.hireName)`, `hireRole` by the then side of `has(answer.hireRole)`, `team` by the then side of `has(answer.team)`, `startDate` by the then side of `has(answer.startDate)` and 2 more |
| `change-rounds-twice` | `cancelled` | loop `changeRounds` taken twice, then left before its bound |
| `preparation-choose-laptop-other-picked-twice` | `complete` | one Preparation: `ChooseLaptop` sends `otherPicked` back to `SetUpEquipment` twice, on the route of `complete` |
| `preparation-choose-laptop-choice-open-twice` | `complete` | one Preparation: `ChooseLaptop` sends `choiceOpen` back to `ChooseLaptop` twice, on the route of `complete` |
| `preparation-attach-contract-contract-given-twice` | `complete` | one Preparation: `AttachContract` sends `contractGiven` back to `RegisterContract` twice, on the route of `complete` |
| `preparation-attach-contract-file-open-twice` | `complete` | one Preparation: `AttachContract` sends `fileOpen` back to `AttachContract` twice, on the route of `complete` |
| `preparation-set-up-equipment-not-confirmed-elsewhere` | `complete` | one Preparation: `SetUpEquipment` sends `notConfirmed`, on the route of `tell-new-date-teams-told` |
| `preparation-choose-laptop-wait-picked` | `complete` | one Preparation: `ChooseLaptop` sends `waitPicked`, on the route of `complete` |
| `preparation-choose-laptop-not-confirmed-elsewhere` | `complete` | one Preparation: `ChooseLaptop` sends `notConfirmed`, on the route of `tell-new-date-teams-told` |
| `preparation-prepare-desk-facilities-cannot-elsewhere` | `complete` | one Preparation: `PrepareDesk` sends `facilitiesCannot`, on the route of `tell-new-date-teams-told` |
| `preparation-prepare-desk-not-confirmed-elsewhere` | `complete` | one Preparation: `PrepareDesk` sends `notConfirmed`, on the route of `tell-new-date-teams-told` |
| `preparation-register-contract-payroll-cannot-elsewhere` | `complete` | one Preparation: `RegisterContract` sends `payrollCannot`, on the route of `tell-new-date-teams-told` |
| `preparation-register-contract-not-confirmed-elsewhere` | `complete` | one Preparation: `RegisterContract` sends `notConfirmed`, on the route of `tell-new-date-teams-told` |
| `preparation-attach-contract-not-confirmed-elsewhere` | `complete` | one Preparation: `AttachContract` sends `notConfirmed`, on the route of `tell-new-date-teams-told` |

Notes:
- no writer of hireName before it is read
- no writer of hireRole before it is read
- no writer of team before it is read
- no writer of startDate before it is read
- no writer of laptop before it is read
- no writer of buddy before it is read
- path complete-request-completed-sets-2 dropped: not realizable by the generated data (CheckRequest sends incomplete, not requestReady)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `who-cancels` | Who records that the offer is withdrawn, which cancels the onboarding before day one? | People Ops. This is practice, not text: People Ops owns the process and records a withdrawn offer, whoever brings the news. | fact | Onboarding.cancel: role people ops, before MeetNewHire |
| `moved-date-redo` | When the Head of People moves the start date, do the teams that already confirmed confirm again for the new date? | No: only the teams that have not confirmed are asked again. Teams that already confirmed are told the new date, which the welcome email then uses. This keeps the process continuing without repeating work already done. | assume | Onboarding/Prepare skipIf spares the teams that confirmed; TellNewDate writes them new-date-notice.md; the email uses startDate, which Escalate changes |
| `team-cannot` | What happens when a team says before the escalation date that it cannot confirm (or gets no laptop choice or no signed contract)? | It waits until five working days before the start date. The text sets that as the escalation point, and the gap can still be closed before then: the manager completes a missing laptop choice, People Ops supplies the signed contract, and IT retries an out-of-stock laptop. | assume | Preparation: ChooseLaptop and AttachContract stay open when turned down, and IT retries, until the forms' deadline at escalateAt; a team that says it cannot confirm goes to WaitForEscalation; both end notConfirmed on that date, which escalates |
| `short-notice` | What happens when the request is completed, or the date moved, with fewer than five working days left before the start date? | It is escalated to the Head of People at once if the teams have not all confirmed, because the escalation condition is already met. The Head of People moves the date or cancels, as the text provides. | assume | Preparation: the forms' deadline at escalateAt has already passed, so the teams still unconfirmed go to Escalate at once |
| `first-week-refused` | Where does the onboarding end when the buddy does not meet the new hire, the new hire refuses the survey, or a needed follow-up is not held? | People Ops is asked what to do. The onboarding is not cancelled, since the text cancels it for a withdrawn offer, not for this, and it is not marked complete until the survey is in and any needed follow-up is held. A buddy who does not meet the new hire can be replaced by People Ops. | assume | Onboarding: MeetNewHire → ReplaceBuddy, Survey → SettleSurvey, FollowUp stays open with People Ops; none ends the run |
| `manager-gives-up` | What happens when the manager turns down the request form or the review of the welcome email instead of answering? | People Ops takes over: it completes the request (getting any missing details from whoever has them), or sends the welcome email as it stands and tells the manager. A manager not answering is no reason to cancel a hire whose offer still stands. | assume | Onboarding: FillRequest and CompleteRequest → TakeOverRequest (People Ops); ReviewEmail → TellManager, then SendEmail |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- IT tries again one day after the manager chooses to wait, not on the next working day: A wait takes a duration or a time computed from known data, and the rules do not know today's date. A wait chosen on a Friday reopens IT's form on Saturday, where it stays until IT answers it. (source: "waiting means IT tries again the next working day")
- The three teams run as one child process that first picks the team's own steps: A spawn starts the same child process for every item; the child's first decision takes each team to its own work. (source: "each owned by a different team")
- The escalation date is kept by each team's own forms: a team that has not confirmed by then ends unconfirmed, which escalates. When the date moves, that team is asked again from its first step, with the new date and the request's laptop choice. A laptop wait begun on the last day before the escalation date ends first, so it escalates up to a day late: The step running the three teams takes no deadline of its own, a wait has only one timer, and only a published confirmation is kept. (source: "If any of the three teams has not confirmed five working days before the start date")
- The buddy, the hiring manager and the new hire are addressed by role, not as the particular person: The model addresses a form to a role; the buddy's and the new hire's names stand in the form's message. (source: "the buddy (named by the manager in the request)")

## Assumptions and ambiguities

- Working days are Monday to Friday, public holidays are not known, and a date starts at 00:00 UTC: The source gives no calendar and no time zone. (source: "three working days before the start date")
- The end of the week is the new hire's fifth working day: Friday for a Monday start: The source does not say what a start in the middle of a week changes; this gives everyone a full first week. (source: "At the end of the week")
- People Ops assigns a missing buddy right after the welcome email goes out, before day one: The buddy must be known by day one, when they meet the new hire. (source: "If no buddy was named, People Ops assigns one from the team")
- An email approved less than three working days before the start date goes out at once: Its day has already come. (source: "The welcome email goes out three working days before the start date")
- People Ops sends the email by hand and confirms it: The source names no mail system, and says that People Ops sends it. (source: "People Ops sends it as it stands")
- The signed contract file is a start parameter, empty when it is not attached: The process starts from the signed offer; the request's items do not include the contract. (source: "Payroll needs the signed contract file")
- The notices to the manager and to the teams are files of the run; People Ops also sees the manager's notice when sending the email: The source names no channel for telling them. (source: "tells the manager")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 2874 lines of JSON; 2 process(es), 35 leaves (0 agent), 40 states with composites;
- library: 46 generated files, 14998 lines; 38 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Onboarding
sequenceDiagram
  participant Onboarding as Onboarding
  actor role_manager as manager
  actor role_people_ops as people ops
  participant Shared as Run's shared data
  participant Preparation as Preparation
  actor role_it as it
  actor role_facilities as facilities
  actor role_payroll as payroll
  actor role_head_of_people as head of people
  actor role_buddy as buddy
  actor role_new_hire as new hire
  Note over Onboarding: RequestIntake
  Onboarding->>role_manager: FillRequest: asks fillRequest
  role_manager-->>Onboarding: answers fillRequest
  Onboarding->>role_people_ops: FillRequest: asks withdrawFillRequest
  role_people_ops-->>Onboarding: answers withdrawFillRequest
  Onboarding->>role_people_ops: TakeOverRequest: asks takeOverRequest
  role_people_ops-->>Onboarding: answers takeOverRequest
  Onboarding->>role_people_ops: ReturnRequest: asks returnRequest
  role_people_ops-->>Onboarding: answers returnRequest
  Onboarding->>role_manager: CompleteRequest: asks completeRequest
  role_manager-->>Onboarding: answers completeRequest
  Onboarding->>role_people_ops: CompleteRequest: asks withdrawCompleteRequest
  role_people_ops-->>Onboarding: answers withdrawCompleteRequest
  Note over Onboarding: again: TakeOverRequest —takenOver→ CheckRequest
  Note over Onboarding: again: CompleteRequest —completed→ CheckRequest
  Note over Onboarding: again: CompleteRequest —requestLeft→ TakeOverRequest
  Onboarding->>role_people_ops: Prepare: asks withdrawPrepare
  role_people_ops-->>Onboarding: answers withdrawPrepare
  Shared-->>Onboarding: Prepare reads confirmations/*.md
  Shared-->>Onboarding: Prepare reads confirmations/facilities.md
  Shared-->>Onboarding: Prepare reads confirmations/it.md
  Shared-->>Onboarding: Prepare reads confirmations/payroll.md
  loop each item of constants.departments
    Onboarding->>+Preparation: Prepare spawns Preparation (department, hireName, hireRole, team, startDate, laptop, signedContract, escalateAt)
      Preparation->>role_it: SetUpEquipment: asks setUpEquipment
      role_it-->>Preparation: answers setUpEquipment
      Preparation->>role_facilities: PrepareDesk: asks prepareDesk
      role_facilities-->>Preparation: answers prepareDesk
      Preparation->>role_payroll: RegisterContract: asks registerContract
      role_payroll-->>Preparation: answers registerContract
      Preparation->>Shared: Confirm writes confirmations/*.md
      Preparation->>role_manager: ChooseLaptop: asks chooseLaptop
      role_manager-->>Preparation: answers chooseLaptop
      Preparation->>role_people_ops: AttachContract: asks attachContract
      role_people_ops-->>Preparation: answers attachContract
      Note over Preparation: again: PrepareDesk —deskReady→ Confirm
      Note over Preparation: again: PrepareDesk —facilitiesCannot→ WaitForEscalation
      Note over Preparation: again: RegisterContract —registered→ Confirm
      Note over Preparation: again: RegisterContract —payrollCannot→ WaitForEscalation
      Note over Preparation: again: ChooseLaptop —otherPicked→ SetUpEquipment
      Note over Preparation: again: AttachContract —contractGiven→ RegisterContract
      Note over Preparation: again: WaitForStock —retryDue→ SetUpEquipment
    Preparation-->>-Onboarding: notConfirmed | confirmed (Prepare joins)
  end
  Shared-->>Onboarding: RecordConfirmations reads confirmations/facilities.md
  Shared-->>Onboarding: RecordConfirmations reads confirmations/it.md
  Shared-->>Onboarding: RecordConfirmations reads confirmations/payroll.md
  Onboarding->>role_head_of_people: Escalate: asks escalate
  role_head_of_people-->>Onboarding: answers escalate
  Onboarding->>role_people_ops: Escalate: asks withdrawEscalate
  role_people_ops-->>Onboarding: answers withdrawEscalate
  Note over Onboarding: WelcomeEmail
  Onboarding->>role_people_ops: WriteEmail: asks writeEmail
  role_people_ops-->>Onboarding: answers writeEmail
  Onboarding->>role_manager: ReviewEmail: asks reviewEmail
  role_manager-->>Onboarding: answers reviewEmail
  Onboarding->>role_people_ops: ReviewEmail: asks withdrawReviewEmail
  role_people_ops-->>Onboarding: answers withdrawReviewEmail
  Note over Onboarding: again: ReviewEmail —changesWanted→ WriteEmail
  Shared-->>Onboarding: TellNewDate reads confirmations/facilities.md
  Shared-->>Onboarding: TellNewDate reads confirmations/it.md
  Shared-->>Onboarding: TellNewDate reads confirmations/payroll.md
  Onboarding->>role_people_ops: WaitToSend: asks withdrawWaitToSend
  role_people_ops-->>Onboarding: answers withdrawWaitToSend
  Onboarding->>role_people_ops: SendEmail: asks sendEmail
  role_people_ops-->>Onboarding: answers sendEmail
  Onboarding->>role_people_ops: WaitForDayOne: asks withdrawWaitForDayOne
  role_people_ops-->>Onboarding: answers withdrawWaitForDayOne
  Onboarding->>role_people_ops: AssignBuddy: asks assignBuddy
  role_people_ops-->>Onboarding: answers assignBuddy
  Onboarding->>role_buddy: MeetNewHire: asks meetNewHire
  role_buddy-->>Onboarding: answers meetNewHire
  Onboarding->>role_people_ops: ReplaceBuddy: asks replaceBuddy
  role_people_ops-->>Onboarding: answers replaceBuddy
  Note over Onboarding: Feedback
  Onboarding->>role_new_hire: Survey: asks survey
  role_new_hire-->>Onboarding: answers survey
  Onboarding->>role_people_ops: SettleSurvey: asks settleSurvey
  role_people_ops-->>Onboarding: answers settleSurvey
  Onboarding->>role_people_ops: FollowUp: asks followUp
  role_people_ops-->>Onboarding: answers followUp
  Note over Onboarding: again: SettleSurvey —surveyAskedAgain→ Survey
  Note over Onboarding: again: WelcomeEmail —reviewLeft→ TellManager
  Note over Onboarding: again: TellNewDate —teamsTold→ RecordRequest
  Note over Onboarding: again: TellManager —told→ WaitToSend
  Note over Onboarding: again: AssignBuddy —assigned→ WaitForDayOne
  Note over Onboarding: again: ReplaceBuddy —buddyReplaced→ MeetNewHire
```

