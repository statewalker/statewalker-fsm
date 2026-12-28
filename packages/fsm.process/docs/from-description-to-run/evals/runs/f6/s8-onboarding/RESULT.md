# RESULT

Verified with stand-ins, no real agent tried: 2 process(es) compiled by the Formalize3 compiler from `model.json` (2853 lines) into 51 files (16898 lines). 43 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
warning D5 Prepare Prepare/Contract: "Contract" shares 0 cells inside and declares 2 outputs and 5 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Onboarding 72 pairs, 29 covering routes; Prepare 33 pairs, 16 covering routes; 9 ms)
cases: ok (39 table leaves, 13323 cases, 31 from cases.json; 2 events produced only with route data; 509 ms)
  paths-needed: 33 crossings, 31 covered, 2 no path checks; keep 1 of 34 paths: prepare-attach-contract-not-confirmed-elsewhere
  NEEDED      Onboarding: parameter laptop of Prepare (Teams → Prepare/PickTeam): no path checks it where it is used
  NEEDED      Onboarding: parameter contract of Prepare (Teams → Prepare/PickTeam): no path checks it where it is used
  branches: 7 decision branches, 7 taken by a path
PASS       as-given (complete)
PASS       assign-buddy-assigned (complete)
PASS       assign-buddy-cancelled (cancelled)
PASS       await-send-day-cancelled-asked-again (cancelled)
PASS       await-send-day-cancelled (cancelled)
PASS       cancelled (cancelled)
PASS       check-request-cancelled (cancelled)
PASS       check-request-returned (complete)
PASS       complete (complete)
PASS       email-rounds-bound (complete)
PASS       email-rounds-twice-asked-again (cancelled)
PASS       email-rounds-twice (cancelled)
PASS       escalate-cancelled-2 (cancelled)
PASS       escalate-cancelled (cancelled)
PASS       escalate-moved-once (complete)
PASS       follow-up-not-held (complete)
PASS       prepare-attach-contract-attached-twice (complete)
PASS       prepare-attach-contract-not-confirmed-elsewhere (complete)
PASS       prepare-choose-laptop-not-confirmed-elsewhere (complete)
PASS       prepare-choose-laptop-switched-twice (complete)
PASS       prepare-choose-laptop-waiting (complete)
PASS       prepare-register-contract-not-confirmed-elsewhere (complete)
PASS       prepare-set-up-desk-not-confirmed-elsewhere (complete)
PASS       request-cancelled-asked-again (cancelled)
PASS       request-cancelled (cancelled)
PASS       review-email-cancelled (cancelled)
PASS       revise-email-cancelled (cancelled)
PASS       send-email-cancelled (cancelled)
PASS       settle-meeting-not-settled (complete)
PASS       settle-meeting-settled (complete)
PASS       settle-survey-not-settled (complete)
PASS       settle-survey-settled (complete)
PASS       teams-cancelled (cancelled)
PASS       write-email-cancelled (cancelled)
AMBIGUOUS  complete: its checks also pass on prepare-attach-contract-attached-twice (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
  unproved  Onboarding: 22 of 72 pair(s) no path's trace takes, each on a covering route: Intake/CheckRequest:reask, Preparation/Teams:childFailed, Preparation/Escalate:reask, Email/ReviewEmail:deadlinePassed, AwaitSendDayAsItStands:cancelled, AwaitSendDayAsItStands:reask, Email/ReviseEmail:deadlinePassed, Email/ReviewEmailLate:sendDayFirst, SendEmail:reask, SendAsItStands:cancelled, SendAsItStands:reask, Email/ReviseEmailLate:sendDayFirst …
  unproved  Prepare: 14 of 33 pair(s) no path's trace takes, each on a covering route: Equipment/SetUpIt:deadlinePassed, Equipment/SetUpIt:reask, SetUpDesk:deadlinePassed, SetUpDesk:reask, Contract/RegisterContract:deadlinePassed, Contract/RegisterContract:reask, Equipment/ChooseLaptop:deadlinePassed, Equipment/ChooseLaptop:reask, Equipment/SetUpItLate:late, SetUpDeskLate:late, Contract/AttachContract:late, Contract/AttachContract:reask …
(the paths a deadline ends, the timers shortened:)
PASS       prepare-attach-contract-late-late-elsewhere (complete)
PASS       prepare-choose-laptop-deadline-passed-late-elsewhere (complete)
PASS       prepare-register-contract-deadline-passed-late-elsewhere (complete)
PASS       prepare-set-up-desk-deadline-passed-late-elsewhere (complete)
PASS       prepare-set-up-it-deadline-passed-late-elsewhere (complete)
PASS       review-email-deadline-passed (complete)
PASS       revise-email-late-send-day-first (complete)
PASS       send-as-it-stands-cancelled (cancelled)
PASS       tell-manager-cancelled (cancelled)
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the waits pass at once: every path no deadline ends;
- the forms' deadlines pass too: `revise-email-late-send-day-first`, `review-email-deadline-passed`, `send-as-it-stands-cancelled`, `tell-manager-cancelled`, `prepare-set-up-it-deadline-passed-late-elsewhere`, `prepare-choose-laptop-deadline-passed-late-elsewhere`, `prepare-set-up-desk-deadline-passed-late-elsewhere`, `prepare-register-contract-deadline-passed-late-elsewhere`, `prepare-attach-contract-late-late-elsewhere`.

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Onboarding/Request: withdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/CheckRating: fine → the end complete: sent as complete
EVENT   Onboarding/FollowUp: held → the end complete: sent as complete
EVENT   Prepare/Publish: published → the end confirmed: sent as confirmed
EVENT   Prepare/HandBack: handedBack → the end unconfirmed: sent as unconfirmed
```

## Findings

- contested `D5:Prepare/Contract`: "Contract" shares 0 cells inside and declares 2 outputs and 5 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells The writer's reason: the phase holds a loop of the source, whose steps belong together
- unchecked `needed:Onboarding`: parameter laptop of Prepare (Teams → Prepare/PickTeam): no path checks it where it is used
- unchecked `needed:Onboarding`: parameter contract of Prepare (Teams → Prepare/PickTeam): no path checks it where it is used

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `complete` | `complete` | the shortest route to the end `complete` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `email-rounds-bound` | `complete` | loop `emailRounds` taken 2 time(s), then `roundsSpent` |
| `check-request-returned` | `complete` | `CheckRequest` sends `returned` back to `Request` twice, the second round with the same answers |
| `escalate-moved-once` | `complete` | `Escalate` sends `moved` back to `Schedule` once |
| `assign-buddy-assigned` | `complete` | `AssignBuddy` sends `assigned` back to `AwaitDayOne` once |
| `settle-meeting-settled` | `complete` | `SettleMeeting` sends `settled` back to `MeetBuddy` twice, the second round with the same answers |
| `settle-meeting-not-settled` | `complete` | `SettleMeeting` sends `notSettled` back to `SettleMeeting` twice, the second round with the same answers |
| `settle-survey-settled` | `complete` | `SettleSurvey` sends `settled` back to `Survey` twice, the second round with the same answers |
| `settle-survey-not-settled` | `complete` | `SettleSurvey` sends `notSettled` back to `SettleSurvey` twice, the second round with the same answers |
| `follow-up-not-held` | `complete` | `FollowUp` sends `notHeld` back to `FollowUp` twice, the second round with the same answers |
| `revise-email-late-send-day-first` | `complete` | `ReviseEmailLate` sends `sendDayFirst` back to `SendAsItStands` once |
| `request-cancelled` | `cancelled` | `Request` is cancelled: `cancelled` |
| `teams-cancelled` | `cancelled` | `Teams` is cancelled: `cancelled` (speculative) |
| `review-email-deadline-passed` | `complete` | `ReviewEmail`'s deadline passes: `deadlinePassed` |
| `await-send-day-cancelled` | `cancelled` | `AwaitSendDay` is cancelled: `cancelled` |
| `check-request-cancelled` | `cancelled` | `CheckRequest` sends `cancelled`, declined |
| `escalate-cancelled` | `cancelled` | `Escalate` sends `cancelled` |
| `escalate-cancelled-2` | `cancelled` | `Escalate` sends `cancelled`, declined |
| `write-email-cancelled` | `cancelled` | `WriteEmail` sends `cancelled`, declined |
| `review-email-cancelled` | `cancelled` | `ReviewEmail` sends `cancelled`, declined |
| `revise-email-cancelled` | `cancelled` | `ReviseEmail` sends `cancelled`, declined |
| `send-email-cancelled` | `cancelled` | `SendEmail` sends `cancelled`, declined |
| `send-as-it-stands-cancelled` | `cancelled` | `SendAsItStands` sends `cancelled`, declined |
| `tell-manager-cancelled` | `cancelled` | `TellManager` sends `cancelled`, declined |
| `assign-buddy-cancelled` | `cancelled` | `AssignBuddy` sends `cancelled`, declined |
| `email-rounds-twice` | `cancelled` | loop `emailRounds` taken twice, then left before its bound |
| `prepare-choose-laptop-switched-twice` | `complete` | one Prepare: `ChooseLaptop` sends `switched` back to `SetUpIt` twice, on the route of `complete` |
| `prepare-attach-contract-attached-twice` | `complete` | one Prepare: `AttachContract` sends `attached` back to `RegisterContract` twice, on the route of `complete` |
| `prepare-set-up-it-deadline-passed-late-elsewhere` | `complete` | one Prepare: `SetUpIt`'s deadline passes, on the route of `escalate-moved` |
| `prepare-choose-laptop-waiting` | `complete` | one Prepare: `ChooseLaptop` sends `waiting`, on the route of `complete` |
| `prepare-choose-laptop-not-confirmed-elsewhere` | `complete` | one Prepare: `ChooseLaptop` sends `notConfirmed`, on the route of `escalate-moved` |
| `prepare-choose-laptop-deadline-passed-late-elsewhere` | `complete` | one Prepare: `ChooseLaptop`'s deadline passes, on the route of `escalate-moved` |
| `prepare-set-up-desk-not-confirmed-elsewhere` | `complete` | one Prepare: `SetUpDesk` sends `notConfirmed`, on the route of `escalate-moved` |
| `prepare-set-up-desk-deadline-passed-late-elsewhere` | `complete` | one Prepare: `SetUpDesk`'s deadline passes, on the route of `escalate-moved` |
| `prepare-register-contract-not-confirmed-elsewhere` | `complete` | one Prepare: `RegisterContract` sends `notConfirmed`, on the route of `escalate-moved` |
| `prepare-register-contract-deadline-passed-late-elsewhere` | `complete` | one Prepare: `RegisterContract`'s deadline passes, on the route of `escalate-moved` |
| `prepare-attach-contract-not-confirmed-elsewhere` | `complete` | one Prepare: `AttachContract` sends `notConfirmed`, on the route of `escalate-moved` |
| `prepare-attach-contract-late-late-elsewhere` | `complete` | one Prepare: `AttachContract`'s deadline passes, on the route of `escalate-moved` |
| `as-given` | `complete` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `email-rounds-twice-asked-again` | `cancelled` | loop `emailRounds` taken twice, then left before its bound; asked again first (a needed answer left blank, a cancel declined): `WriteEmail`, `ReviewEmail`, `ReviseEmail` (speculative) |
| `request-cancelled-asked-again` | `cancelled` | `Request` is cancelled: `cancelled`; asked again first (a needed answer left blank, a cancel declined): `Request` (speculative) |
| `await-send-day-cancelled-asked-again` | `cancelled` | `AwaitSendDay` is cancelled: `cancelled`; asked again first (a needed answer left blank, a cancel declined): `AwaitSendDay` (speculative) |

Notes:
- no writer of startDate before it is read
- no writer of laptop before it is read
- path request-requested-sets dropped: not realizable by the generated data (CheckRequest sends reask, not foundComplete)
- path request-requested-sets-2 dropped: not realizable by the generated data (CheckRequest sends reask, not foundComplete)
- path escalate-moved-none dropped: not realizable by the generated data (Escalate sends reask, not moved)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `moved-date` | When the Head of People moves the start date, must the teams that already confirmed confirm again for the new date? | No: their confirmations stand, only the others go on. The text says "the process continues with the new date", not that it restarts, and in practice an ordered laptop, a prepared desk and a registered contract carry over. The welcome email and its timing use the new date. | assume | Teams' skipIf spares the confirmed teams; Escalate's moved goes to Schedule, which counts sendAt anew |
| `offer-withdrawn` | Who records that the offer is withdrawn and so cancels the onboarding? | People Ops. This is practice, not text: People Ops owns the process, so whoever learns of the withdrawal tells them and they record it. | fact | Onboarding's cancel (role people ops, before MeetBuddy) |
| `team-refuses` | A team says before the time limit that it cannot confirm: when is that escalated? | With the escalation, once the other teams have confirmed or run out of time. The text's only trigger is that a team "has not confirmed five working days before the start date", and one escalation gives the Head of People the full picture for moving or cancelling. | assume | Prepare's notConfirmed ends unconfirmed; Teams sends teamLate to Escalate once every team has ended |
| `first-week-undone` | What happens when, from day one on, the buddy does not meet the new hire, the survey is not answered or the follow-up is not held? | People Ops is asked to settle it. The text says "the onboarding is complete when the survey is in and, if needed, the follow-up is held", so it is not complete without them, and it only provides for cancellation when the offer is withdrawn before day one. | assume | SettleMeeting and SettleSurvey (People Ops), each back to the step not done; FollowUp stays with People Ops until it is held |
| `email-late` | The welcome email is not settled three working days before the start date: what then? | It goes out as it stands on that day, and People Ops tells the manager. The text fixes the date ("goes out three working days before the start date"), and the new hire getting their start details in time matters more than further edits. | assume | The sendAt deadlines of ReviewEmail and ReviseEmail, then SendAsItStands and TellManager |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- IT tries again one day after the manager chose to wait, not on the next working day: A wait takes a fixed duration; the model has no clock to skip a weekend with. On a Friday IT is asked again on Saturday and can answer on Monday. (source: "waiting means IT tries again the next working day")
- The form of day one goes to the buddy role, with the buddy's name in its message: A form addresses a role, not one particular person. (source: "the buddy (named by the manager in the request) meets the new hire")
- Onboarding: a cancel turned down in Teams is not offered again there: to offer it anew the step would start over: its children stopped, its timer from the beginning; the next step that waits offers it

## Assumptions and ambiguities

- Working days are Monday to Friday, dates count from midnight UTC, and the first week ends on its Friday at 16:00 UTC: The source names no calendar, holidays, time zone or hour. (source: "three working days before the start date")
- The request has an optional field for the signed contract file: Payroll needs the file, and the source does not say where it would be attached. (source: "if it is not attached")
- A missing buddy is assigned before day one, after the welcome email went out: The buddy meets the new hire on day one, so must be known by then. (source: "If no buddy was named, People Ops assigns one from the team")
- The Head of People moves the start date only to a later one: The teams are already late for the present date. (source: "moves the start date")
- What People Ops settles in the first week is then asked again of the one who had not done it; the onboarding stays open until it is done: The owner has People Ops settle it, and the onboarding is neither complete without it nor cancelled after day one. (source: "the onboarding is complete when the survey is in and, if needed, the follow-up is held")
- A welcome email not yet written on the day it should go out goes out as soon as People Ops has written it: There is no email to send as it stands before that. (source: "The welcome email goes out three working days before the start date")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 2853 lines of JSON; 2 process(es), 39 leaves (0 agent), 47 states with composites;
- library: 51 generated files, 16898 lines; 43 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Onboarding
sequenceDiagram
  participant Onboarding as Onboarding
  actor role_manager as manager
  actor role_people_ops as people ops
  participant Shared as Run's shared data
  participant Prepare as Prepare
  actor role_it as it
  actor role_facilities as facilities
  actor role_payroll as payroll
  actor role_head_of_people as head of people
  actor role_buddy as buddy
  actor role_new_hire as new hire
  Note over Onboarding: Intake
  Onboarding->>role_manager: Request: asks request
  role_manager-->>Onboarding: answers request
  Onboarding->>role_people_ops: Request: asks withdrawRequest
  role_people_ops-->>Onboarding: answers withdrawRequest
  Onboarding->>role_people_ops: CheckRequest: asks checkRequest
  role_people_ops-->>Onboarding: answers checkRequest
  Note over Onboarding: again: CheckRequest —returned→ Request
  Note over Onboarding: Preparation
  Onboarding->>role_people_ops: Teams: asks withdrawTeams
  role_people_ops-->>Onboarding: answers withdrawTeams
  Shared-->>Onboarding: Teams reads confirmed/*.md
  Shared-->>Onboarding: Teams reads confirmed/facilities.md
  Shared-->>Onboarding: Teams reads confirmed/it.md
  Shared-->>Onboarding: Teams reads confirmed/payroll.md
  Shared-->>Onboarding: Teams reads handback/it.md
  Shared-->>Onboarding: Teams reads handback/payroll.md
  loop each item of constants.teams
    Onboarding->>+Prepare: Teams spawns Prepare (unit, name, jobRole, team, startDate, laptop, contract, escalateAt)
      Note over Prepare: Equipment
      Prepare->>role_it: SetUpIt: asks setUpIt
      role_it-->>Prepare: answers setUpIt
      Prepare->>role_manager: ChooseLaptop: asks chooseLaptop
      role_manager-->>Prepare: answers chooseLaptop
      Note over Prepare: again: ChooseLaptop —switched→ SetUpIt
      Note over Prepare: again: AwaitNextDay —nextDay→ SetUpIt
      Prepare->>role_facilities: SetUpDesk: asks setUpDesk
      role_facilities-->>Prepare: answers setUpDesk
      Note over Prepare: Contract
      Prepare->>role_payroll: RegisterContract: asks registerContract
      role_payroll-->>Prepare: answers registerContract
      Prepare->>role_people_ops: AttachContract: asks attachContract
      role_people_ops-->>Prepare: answers attachContract
      Note over Prepare: again: AttachContract —attached→ RegisterContract
      Prepare->>Shared: Publish writes confirmed/*.md
      Prepare->>Shared: Publish writes handback/*.md
      Prepare->>Shared: HandBack writes handback/*.md
      Note over Prepare: again: Equipment —late→ HandBack
      Note over Prepare: again: SetUpDesk —done→ Publish
      Note over Prepare: again: SetUpDesk —notConfirmed→ HandBack
      Note over Prepare: again: Contract —done→ Publish
      Note over Prepare: again: Contract —notConfirmed→ HandBack
      Note over Prepare: again: Contract —late→ HandBack
      Note over Prepare: again: SetUpDeskLate —late→ HandBack
    Prepare-->>-Onboarding: confirmed | unconfirmed (Teams joins)
  end
  Onboarding->>role_head_of_people: Escalate: asks escalate
  role_head_of_people-->>Onboarding: answers escalate
  Onboarding->>role_people_ops: Escalate: asks withdrawEscalate
  role_people_ops-->>Onboarding: answers withdrawEscalate
  Note over Onboarding: again: Escalate —moved→ Schedule
  Note over Onboarding: Email
  Onboarding->>role_people_ops: WriteEmail: asks writeEmail
  role_people_ops-->>Onboarding: answers writeEmail
  Onboarding->>role_manager: ReviewEmail: asks reviewEmail
  role_manager-->>Onboarding: answers reviewEmail
  Onboarding->>role_people_ops: ReviewEmail: asks withdrawReviewEmail
  role_people_ops-->>Onboarding: answers withdrawReviewEmail
  Onboarding->>role_people_ops: ReviseEmail: asks reviseEmail
  role_people_ops-->>Onboarding: answers reviseEmail
  Note over Onboarding: again: ReviseEmail —revised→ ComposeEmail
  Onboarding->>role_people_ops: AwaitSendDay: asks withdrawAwaitSendDay
  role_people_ops-->>Onboarding: answers withdrawAwaitSendDay
  Onboarding->>role_people_ops: AwaitSendDayAsItStands: asks withdrawAwaitSendDayAsItStands
  role_people_ops-->>Onboarding: answers withdrawAwaitSendDayAsItStands
  Onboarding->>role_people_ops: SendAsItStands: asks sendAsItStands
  role_people_ops-->>Onboarding: answers sendAsItStands
  Onboarding->>role_people_ops: SendEmail: asks sendEmail
  role_people_ops-->>Onboarding: answers sendEmail
  Onboarding->>role_people_ops: TellManager: asks tellManager
  role_people_ops-->>Onboarding: answers tellManager
  Onboarding->>role_people_ops: AwaitDayOne: asks withdrawAwaitDayOne
  role_people_ops-->>Onboarding: answers withdrawAwaitDayOne
  Onboarding->>role_people_ops: AssignBuddy: asks assignBuddy
  role_people_ops-->>Onboarding: answers assignBuddy
  Note over Onboarding: FirstWeek
  Onboarding->>role_buddy: MeetBuddy: asks meetBuddy
  role_buddy-->>Onboarding: answers meetBuddy
  Onboarding->>role_people_ops: SettleMeeting: asks settleMeeting
  role_people_ops-->>Onboarding: answers settleMeeting
  Onboarding->>role_new_hire: Survey: asks survey
  role_new_hire-->>Onboarding: answers survey
  Onboarding->>role_people_ops: SettleSurvey: asks settleSurvey
  role_people_ops-->>Onboarding: answers settleSurvey
  Onboarding->>role_people_ops: FollowUp: asks followUp
  role_people_ops-->>Onboarding: answers followUp
  Note over Onboarding: again: SettleMeeting —settled→ MeetBuddy
  Note over Onboarding: again: SettleSurvey —settled→ Survey
  Note over Onboarding: again: AwaitSendDayAsItStands —sendDayCame→ SendAsItStands
  Note over Onboarding: again: TellManager —told→ BuddyNamed
  Note over Onboarding: again: AssignBuddy —assigned→ AwaitDayOne
```

