# RESULT

Verified: 2 process(es) compiled by the Formalize3 compiler from `model.json` (2875 lines) into 50 files (15387 lines). 42 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
warning D5 Preparation Preparation/Laptop: "Laptop" shares 1 cells inside and declares 1 outputs and 5 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Onboarding 67 pairs, 27 covering routes; Preparation 29 pairs, 16 covering routes; 8 ms)
cases: ok (35 table leaves, 12320 cases, 36 from cases.json; 475 ms)
  paths-needed: 36 crossings, 34 covered, 2 no path checks; keep 1 of 37 paths: preparation-attach-contract-turned-down-elsewhere
  NEEDED      Onboarding: parameter laptop of Preparation (Prepare → Preparation/Owner): no path checks it where it is used
  NEEDED      Onboarding: parameter contract of Preparation (Prepare → Preparation/Owner): no path checks it where it is used
  branches: 9 decision branches, 9 taken by a path
PASS       assign-buddy-cancelled (cancelled)
PASS       buddy-named-unnamed (complete)
PASS       cancelled (cancelled)
PASS       change-rounds-bound (complete)
PASS       change-rounds-twice-asked-again (cancelled)
PASS       change-rounds-twice (cancelled)
PASS       complete-request-cancelled (cancelled)
PASS       complete-request-completed-once (complete)
PASS       complete (complete)
PASS       escalate-cancelled-2 (cancelled)
PASS       escalate-cancelled (cancelled)
PASS       follow-up-not-complete (notComplete)
PASS       follow-up-rescheduled-2 (complete)
PASS       follow-up-rescheduled (complete)
PASS       not-complete (notComplete)
PASS       preparation-attach-contract-turned-down-elsewhere (complete)
PASS       preparation-pick-laptop-other-picked (complete)
PASS       preparation-pick-laptop-turned-down-elsewhere (complete)
PASS       preparation-pick-laptop-wait-picked-twice (complete)
PASS       preparation-prepare-desk-turned-down-elsewhere (complete)
PASS       preparation-register-contract-contract-missing (complete)
PASS       preparation-register-contract-turned-down-elsewhere (complete)
PASS       prepare-cancelled (cancelled)
PASS       reassign-buddy-reassigned (complete)
PASS       request-cancelled-asked-again (cancelled)
PASS       request-cancelled (cancelled)
PASS       request-requested-sets (complete)
PASS       return-request-cancelled (cancelled)
PASS       review-email-changes-asked (complete)
PASS       revise-email-cancelled (cancelled)
PASS       send-email-cancelled (cancelled)
PASS       survey-reminded-refused-again (complete)
PASS       survey-reminded-surveyed (complete)
PASS       tell-teams-teams-told (complete)
PASS       until-sending-cancelled-asked-again (cancelled)
PASS       until-sending-cancelled (cancelled)
PASS       write-email-cancelled (cancelled)
AMBIGUOUS  cancelled: its checks also pass on request-cancelled-asked-again (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  complete: its checks also pass on preparation-register-contract-contract-missing (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
  unproved  Onboarding: 14 of 67 pair(s) no path's trace takes, each on a covering route: Intake/ReturnRequest:reask, Prepare:childFailed, Intake/CompleteRequest:reask, Escalate:reask, WelcomeEmail/ReviewEmail:cancelled, SendEmail:reask, AssignBuddy:reask, UntilDayOne:cancelled, UntilDayOne:reask, Meet:reask, ReassignBuddy:reask, Feedback/Survey:reask …
  unproved  Preparation: 10 of 29 pair(s) no path's trace takes, each on a covering route: Laptop/OrderLaptop:late, Laptop/OrderLaptop:reask, PrepareDesk:late, PrepareDesk:reask, Contract/RegisterContract:late, Contract/RegisterContract:reask, Laptop/PickLaptop:late, Laptop/PickLaptop:reask, Contract/AttachContract:late, Contract/AttachContract:reask
(the paths a deadline ends, the timers shortened:)
PASS       preparation-attach-contract-late-elsewhere (complete)
PASS       preparation-order-laptop-late-elsewhere (complete)
PASS       preparation-pick-laptop-late-elsewhere (complete)
PASS       preparation-prepare-desk-late-elsewhere (complete)
PASS       preparation-register-contract-late-elsewhere (complete)
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Onboarding/Request: dropped → the end cancelled: sent as cancelled
EVENT   Onboarding/CompleteRequest: dropped → the end cancelled: sent as cancelled
EVENT   Onboarding/ReassignBuddy: noBuddy → the end notComplete: sent as notComplete
EVENT   Onboarding/FollowUp: neverHeld → the end notComplete: sent as notComplete
EVENT   Onboarding/CloseRecord: recorded → the end complete: sent as complete
```

## Findings

- contested `D5:Preparation/Laptop`: "Laptop" shares 1 cells inside and declares 1 outputs and 5 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells The writer's reason: the phase holds a loop of the source, whose steps belong together

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `complete` | `complete` | the shortest route to the end `complete` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `not-complete` | `notComplete` | the shortest route to the end `notComplete` |
| `change-rounds-bound` | `complete` | loop `changeRounds` taken 2 time(s), then `keptAsItStands` |
| `complete-request-completed-once` | `complete` | `CompleteRequest` sends `completed` back to `Completeness` once |
| `tell-teams-teams-told` | `complete` | `TellTeams` sends `teamsTold` back to `Prepare` twice, the second round with the same answers |
| `reassign-buddy-reassigned` | `complete` | `ReassignBuddy` sends `reassigned` back to `Meet` twice, the second round with the same answers |
| `survey-reminded-surveyed` | `complete` | `SurveyReminded` sends `surveyed` back to `Rating` once |
| `survey-reminded-refused-again` | `complete` | `SurveyReminded` sends `refusedAgain` back to `CloseRecord` once |
| `follow-up-rescheduled` | `complete` | `FollowUp` sends `rescheduled` back to `FollowUp` twice, the second round with the same answers |
| `request-cancelled` | `cancelled` | `Request` is cancelled: `cancelled` |
| `prepare-cancelled` | `cancelled` | `Prepare` is cancelled: `cancelled` (speculative) |
| `until-sending-cancelled` | `cancelled` | `UntilSending` is cancelled: `cancelled` |
| `return-request-cancelled` | `cancelled` | `ReturnRequest` sends `cancelled`, declined |
| `complete-request-cancelled` | `cancelled` | `CompleteRequest` sends `cancelled`, declined |
| `escalate-cancelled` | `cancelled` | `Escalate` sends `cancelled` |
| `escalate-cancelled-2` | `cancelled` | `Escalate` sends `cancelled`, declined |
| `write-email-cancelled` | `cancelled` | `WriteEmail` sends `cancelled`, declined |
| `review-email-changes-asked` | `complete` | `ReviewEmail` sends `changesAsked`, declined |
| `revise-email-cancelled` | `cancelled` | `ReviseEmail` sends `cancelled`, declined |
| `send-email-cancelled` | `cancelled` | `SendEmail` sends `cancelled`, declined |
| `buddy-named-unnamed` | `complete` | `BuddyNamed` sends `unnamed` |
| `assign-buddy-cancelled` | `cancelled` | `AssignBuddy` sends `cancelled`, declined |
| `follow-up-not-complete` | `notComplete` | `FollowUp` sends `notComplete` |
| `follow-up-rescheduled-2` | `complete` | `FollowUp` sends `rescheduled`, declined |
| `request-requested-sets` | `complete` | `Request` sets `newHire` by the then side of `has(answer.newHire)`, `jobRole` by the then side of `has(answer.jobRole)`, `team` by the then side of `has(answer.team)`, `startDate` by the then side of `has(answer.startDate)` and 3 more |
| `change-rounds-twice` | `cancelled` | loop `changeRounds` taken twice, then left before its bound |
| `preparation-pick-laptop-wait-picked-twice` | `complete` | one Preparation: `PickLaptop` sends `waitPicked` back to `OrderLaptop` twice, on the route of `complete` |
| `preparation-order-laptop-late-elsewhere` | `complete` | one Preparation: `OrderLaptop` sends `late`, on the route of `tell-teams-teams-told` |
| `preparation-pick-laptop-other-picked` | `complete` | one Preparation: `PickLaptop` sends `otherPicked`, on the route of `complete` |
| `preparation-pick-laptop-turned-down-elsewhere` | `complete` | one Preparation: `PickLaptop` sends `turnedDown`, on the route of `tell-teams-teams-told` |
| `preparation-pick-laptop-late-elsewhere` | `complete` | one Preparation: `PickLaptop` sends `late`, on the route of `tell-teams-teams-told` |
| `preparation-prepare-desk-turned-down-elsewhere` | `complete` | one Preparation: `PrepareDesk` sends `turnedDown`, on the route of `tell-teams-teams-told` |
| `preparation-prepare-desk-late-elsewhere` | `complete` | one Preparation: `PrepareDesk` sends `late`, on the route of `tell-teams-teams-told` |
| `preparation-register-contract-contract-missing` | `complete` | one Preparation: `RegisterContract` sends `contractMissing`, on the route of `complete` |
| `preparation-register-contract-turned-down-elsewhere` | `complete` | one Preparation: `RegisterContract` sends `turnedDown`, on the route of `tell-teams-teams-told` |
| `preparation-register-contract-late-elsewhere` | `complete` | one Preparation: `RegisterContract` sends `late`, on the route of `tell-teams-teams-told` |
| `preparation-attach-contract-turned-down-elsewhere` | `complete` | one Preparation: `AttachContract` sends `turnedDown`, on the route of `tell-teams-teams-told` |
| `preparation-attach-contract-late-elsewhere` | `complete` | one Preparation: `AttachContract` sends `late`, on the route of `tell-teams-teams-told` |
| `change-rounds-twice-asked-again` | `cancelled` | loop `changeRounds` taken twice, then left before its bound; asked again first (a needed answer left blank, a cancel declined): `WriteEmail`, `ReviewEmail`, `ReviseEmail` (speculative) |
| `request-cancelled-asked-again` | `cancelled` | `Request` is cancelled: `cancelled`; asked again first (a needed answer left blank, a cancel declined): `Request` (speculative) |
| `until-sending-cancelled-asked-again` | `cancelled` | `UntilSending` is cancelled: `cancelled`; asked again first (a needed answer left blank, a cancel declined): `UntilSending` (speculative) |

Notes:
- no writer of newHire before it is read
- no writer of jobRole before it is read
- no writer of team before it is read
- no writer of startDate before it is read
- no writer of laptop before it is read
- no writer of buddyName before it is read

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `offer-withdrawn` | Who records that the offer is withdrawn, which cancels the onboarding? | People Ops records it. The hiring manager or anyone else who hears of the withdrawal tells People Ops. This is practice, not text: the text names no recorder, but People Operations owns the process. | fact | Onboarding.cancel (role people-ops, before Meet) and the People Ops forms' decline |
| `team-turns-down` | What happens when a team, or the person it asks, turns its request down before the escalation date? | It counts as not confirmed. The other teams carry on, and People Ops escalates to the Head of People no later than five working days before the start date, without waiting past that date for the others. I favour this because the text's only remedy for a missing confirmation is that escalation ("If any of the three teams has not confirmed five working days before the start date"). IT's out-of-stock choice between the other model and waiting still works as written. | assume | Preparation end turnedDown, not in the join of Prepare: teamUnconfirmed → Escalate; every team form, IT's retry included, has the deadline escalateAt |
| `moved-date` | When the Head of People moves the start date, do teams that already confirmed confirm again for the new date? | No, their confirmations stand. People Ops tells the teams the new date, and only teams that have not confirmed still need to. A laptop, accounts, badge, desk and contract registration normally carry over to a new date, and the text says only that "the process continues with the new date". | assume | Prepare.skipIf spares the confirmed teams; TellTeams writes teams-notice.md with the new date |
| `buddy-unavailable` | What happens when the buddy cannot meet the new hire on day one? | People Ops assigns another buddy from the team. The purpose is that someone meets the new hire on day one, and the text already has People Ops do this when no buddy was named: "If no buddy was named, People Ops assigns one from the team." | assume | Meet.buddyUnavailable → ReassignBuddy → Meet |
| `survey-refused` | How does the onboarding end when the new hire refuses the survey? | It is complete without the survey, after People Ops has sent a reminder, with the refusal noted on the record. The text does not cover refusal. "Cancelled" would be wrong for someone who has already started, since the text cancels for an offer withdrawn "before day one", and a refusal is not a rating of 2 or below that calls for a follow-up. | assume | Survey.surveyRefused → RemindSurvey → SurveyReminded, then refusedAgain → CloseRecord (refusal in record.md) → complete |
| `follow-up-not-held` | How does the onboarding end when a needed follow-up conversation is not held? | It is not complete: "the onboarding is complete when the survey is in and, if needed, the follow-up is held". People Ops should keep it open and reschedule. If the conversation can never be held (for example, the person has left), it stops as not complete. Of the two options, take the first, but only in that final case, and do not report it as an offer-withdrawal cancellation. | fact | FollowUp.rescheduled reopens FollowUp; neverHeld → the end notComplete, apart from cancelled |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- The buddy's form goes to the buddy role, naming the buddy in its message: The model addresses roles, not one particular person. (source: "the buddy (named by the manager in the request)")
- No timer holds IT back until the next working day: its order form reopens at once and tells it to try again then: The model has no clock to find the next working day, and a timer could not be cut short by the escalation date, past which the owner wants no waiting. The form carries that deadline. (source: "waiting means IT tries again the next working day")

## Assumptions and ambiguities

- Working days are Monday to Friday, public holidays are not skipped, and the start date is a working day; days begin at 00:00 UTC: The source names no calendar or time zone. (source: "three working days before the start date")
- The first week ends on the Friday of the week of the start date: The source does not say which day the survey is sent. (source: "At the end of the week")
- The manager may attach the signed contract to the request; it is not one of the fields whose absence returns the request: The source says it may be attached, not where, and has Payroll ask for it when it is not. (source: "if it is not attached, Payroll asks People Ops for it")
- The escalation opens the Head of People's form by itself: People Ops decides nothing in it, so no separate step of theirs is needed. (source: "People Ops escalates to the Head of People")
- A manager who turns the email review down counts as asking for changes: An approver declining does not approve; the two rounds still bound it. (source: "either approves it or asks for changes")
- When People Ops assigns no other buddy after one turned day one down, the onboarding stops as not complete: The owner has another buddy assigned; the source names nothing for when there is none, and it is too late to cancel. (source: "People Ops assigns one from the team")

## Out of scope

- That the checklist is used for every new employee: Each run handles one new employee; starting a run for each is the caller's. (source: "Use this checklist for every new employee")

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 2875 lines of JSON; 2 process(es), 35 leaves (0 agent), 42 states with composites;
- library: 50 generated files, 15387 lines; 42 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Onboarding
sequenceDiagram
  participant Onboarding as Onboarding
  actor role_hiring_manager as hiring-manager
  actor role_people_ops as people-ops
  participant Shared as Run's shared data
  participant Preparation as Preparation
  actor role_it as it
  actor role_facilities as facilities
  actor role_payroll as payroll
  actor role_head_of_people as head-of-people
  actor role_buddy as buddy
  actor role_new_hire as new-hire
  Note over Onboarding: Intake
  Onboarding->>role_hiring_manager: Request: asks request
  role_hiring_manager-->>Onboarding: answers request
  Onboarding->>role_people_ops: Request: asks withdrawRequest
  role_people_ops-->>Onboarding: answers withdrawRequest
  Onboarding->>role_people_ops: ReturnRequest: asks returnRequest
  role_people_ops-->>Onboarding: answers returnRequest
  Onboarding->>role_hiring_manager: CompleteRequest: asks completeRequest
  role_hiring_manager-->>Onboarding: answers completeRequest
  Onboarding->>role_people_ops: CompleteRequest: asks withdrawCompleteRequest
  role_people_ops-->>Onboarding: answers withdrawCompleteRequest
  Note over Onboarding: again: CompleteRequest —completed→ Completeness
  Onboarding->>role_people_ops: Prepare: asks withdrawPrepare
  role_people_ops-->>Onboarding: answers withdrawPrepare
  Shared-->>Onboarding: Prepare reads choices/it.md
  Shared-->>Onboarding: Prepare reads choices/payroll.md
  Shared-->>Onboarding: Prepare reads confirmations/*.md
  loop each item of params.teams
    Onboarding->>+Preparation: Prepare spawns Preparation (owner, newHire, jobRole, team, startDate, laptop, contract, escalateAt)
      Note over Preparation: Laptop
      Preparation->>role_it: OrderLaptop: asks orderLaptop
      role_it-->>Preparation: answers orderLaptop
      Preparation->>role_hiring_manager: PickLaptop: asks pickLaptop
      role_hiring_manager-->>Preparation: answers pickLaptop
      Preparation->>Shared: KeepLaptop writes choices/*.md
      Note over Preparation: again: PickLaptop —waitPicked→ OrderLaptop
      Note over Preparation: again: KeepLaptop —laptopKept→ OrderLaptop
      Preparation->>role_facilities: PrepareDesk: asks prepareDesk
      role_facilities-->>Preparation: answers prepareDesk
      Note over Preparation: Contract
      Preparation->>role_payroll: RegisterContract: asks registerContract
      role_payroll-->>Preparation: answers registerContract
      Preparation->>role_people_ops: AttachContract: asks attachContract
      role_people_ops-->>Preparation: answers attachContract
      Preparation->>Shared: KeepContract writes choices/*.md
      Note over Preparation: again: KeepContract —contractKept→ RegisterContract
      Preparation->>Shared: Publish writes confirmations/*.md
      Note over Preparation: again: PrepareDesk —deskReady→ Publish
      Note over Preparation: again: Contract —registered→ Publish
    Preparation-->>-Onboarding: turnedDown | late | confirmed (Prepare joins)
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
  Onboarding->>role_head_of_people: Escalate: asks escalate
  role_head_of_people-->>Onboarding: answers escalate
  Onboarding->>role_people_ops: Escalate: asks withdrawEscalate
  role_people_ops-->>Onboarding: answers withdrawEscalate
  Onboarding->>role_people_ops: UntilSending: asks withdrawUntilSending
  role_people_ops-->>Onboarding: answers withdrawUntilSending
  Onboarding->>role_people_ops: SendEmail: asks sendEmail
  role_people_ops-->>Onboarding: answers sendEmail
  Onboarding->>role_people_ops: AssignBuddy: asks assignBuddy
  role_people_ops-->>Onboarding: answers assignBuddy
  Onboarding->>role_people_ops: UntilDayOne: asks withdrawUntilDayOne
  role_people_ops-->>Onboarding: answers withdrawUntilDayOne
  Onboarding->>role_buddy: Meet: asks meet
  role_buddy-->>Onboarding: answers meet
  Onboarding->>role_people_ops: ReassignBuddy: asks reassignBuddy
  role_people_ops-->>Onboarding: answers reassignBuddy
  Note over Onboarding: Feedback
  Onboarding->>role_new_hire: Survey: asks survey
  role_new_hire-->>Onboarding: answers survey
  Onboarding->>role_people_ops: FollowUp: asks followUp
  role_people_ops-->>Onboarding: answers followUp
  Onboarding->>role_new_hire: SurveyReminded: asks surveyReminded
  role_new_hire-->>Onboarding: answers surveyReminded
  Note over Onboarding: again: SurveyReminded —surveyed→ Rating
  Note over Onboarding: again: TellManager —managerTold→ UntilSending
  Note over Onboarding: again: TellTeams —teamsTold→ Prepare
  Note over Onboarding: again: AssignBuddy —assigned→ UntilDayOne
  Note over Onboarding: again: ReassignBuddy —reassigned→ Meet
  Note over Onboarding: again: Feedback —fine→ CloseRecord
  Note over Onboarding: again: Feedback —held→ CloseRecord
```

