# RESULT

Verified with stand-ins, no real agent tried: 3 process(es) compiled by the Formalize3 compiler from `model.json` (3084 lines) into 48 files (14677 lines). 38 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
warning D5 TeamPreparation TeamPreparation/Laptop: "Laptop" shares 1 cells inside and declares 1 outputs and 6 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Onboarding 70 pairs, 30 covering routes; TeamPreparation 36 pairs, 16 covering routes; UndoPreparation 12 pairs, 6 covering routes; 10 ms)
cases: ok (46 table leaves, 15595 cases, 42 from cases.json; 601 ms)
  warning   NO CASE Onboarding/Preparation/Escalate: dateMoved: no case makes its rule hold (when forms.escalate.status == "answered" && (forms.escalate.value.decision == "move" && has(forms.escalate.value.newStartDate); it reads forms.escalate.value.decision, forms.escalate.value.newStartDate, vars.startDate together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Onboarding/AllConfirmed: the simulated data takes allConfirmed, not teamUnconfirmed (the route's earlier inputs decide it))
  unreached Onboarding/Preparation/Escalate: rule 1 (dateMoved) never holds in 1011 cases
  paths-needed: 35 crossings, 32 covered, 3 no path checks; keep 2 of 31 paths: assign-buddy-cancel-asked, team-preparation-ask-model-cannot-confirm-twice
  NEEDED      Onboarding: parameter laptop of TeamPreparation (PrepareTeams → TeamPreparation/WhichTeam): no path checks it where it is used
  NEEDED      Onboarding: parameter contractFile of TeamPreparation (PrepareTeams → TeamPreparation/ContractAttached): no path checks it where it is used
  NEEDED      Onboarding: parameter owner of UndoPreparation (UndoTeams → UndoPreparation/WhoseWork): no path checks it where it is used
  branches: 18 decision branches, 14 taken by a path
  BRANCH      Onboarding/AllConfirmed:teamUnconfirmed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      UndoPreparation/WhoseWork:itsIt: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      UndoPreparation/WhoseWork:itsFacilities: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      UndoPreparation/WhoseWork:itsPayroll: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
PASS       answer-survey-survey-put-off (complete)
PASS       assign-buddy-buddy-assigned (complete)
PASS       assign-buddy-cancel-asked (cancelled)
PASS       cancelled (cancelled)
PASS       complete-request-cancelled-asked-again (cancelled)
PASS       complete-request-cancelled (cancelled)
PASS       complete-request-completed-once (complete)
PASS       complete-request-completed-sets-incomplete (cancelled)
PASS       complete (complete)
PASS       completeness-incomplete-arm-4 (complete)
PASS       email-rounds-bound-went-as-it-stood (cancelled)
PASS       email-rounds-twice (cancelled)
PASS       fill-request-cancel-asked-asked-again (cancelled)
PASS       fill-request-cancel-asked (cancelled)
PASS       fill-request-requested-sets-2-incomplete (cancelled)
PASS       follow-up-follow-up-put-off (complete)
PASS       prepare-teams-cancel-asked (cancelled)
PASS       replace-buddy-buddy-replaced-once (complete)
PASS       replace-buddy-replacement-put-off (complete)
PASS       return-request-cancel-asked (cancelled)
PASS       review-email-changes-asked (complete)
PASS       send-email-cancel-asked (cancelled)
PASS       send-time-cancel-asked-asked-again (cancelled)
PASS       send-time-cancel-asked (cancelled)
PASS       team-preparation-ask-model-cannot-confirm-twice (complete)
PASS       team-preparation-ask-model-wait-picked (complete)
PASS       team-preparation-give-contract-cannot-confirm-twice-given (complete)
PASS       team-preparation-order-laptop-cannot-confirm-twice (complete)
PASS       team-preparation-prepare-desk-cannot-confirm-twice (complete)
PASS       team-preparation-register-contract-cannot-confirm-twice (complete)
PASS       write-email-cancel-asked (cancelled)
AMBIGUOUS  complete: its checks also pass on team-preparation-give-contract-cannot-confirm-twice-given, team-preparation-prepare-desk-cannot-confirm-twice, team-preparation-register-contract-cannot-confirm-twice (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
  unproved  Onboarding: 23 of 70 pair(s) no path's trace takes, each on a covering route: UndoTeams:childFailed, Request/CompleteRequest:cancelAsked, Request/CompleteRequest:reask, Preparation/PrepareTeams:childFailed, Preparation/AllConfirmed:teamUnconfirmed, Preparation/Escalate:dateMoved, Preparation/Escalate:headCancelled, Preparation/Escalate:cancelAsked, Preparation/Escalate:reask, WelcomeEmail/ReviewEmail:deadlinePassed, WelcomeEmail/ReviewEmail:cancelAsked, WelcomeEmail/ReviewEmail:reask …
  unproved  TeamPreparation: 15 of 36 pair(s) no path's trace takes, each on a covering route: Laptop/OrderLaptop:deadlinePassed, Laptop/OrderLaptop:reask, PrepareDesk:deadlinePassed, PrepareDesk:reask, Laptop/AskModel:deadlinePassed, Laptop/AskModel:reask, Laptop/OrderLaptopLate:notConfirmed, PrepareDeskLate:notConfirmed, GiveContract:deadlinePassed, GiveContract:reask, RegisterContract:deadlinePassed, RegisterContract:reask …
  unproved  UndoPreparation: 6 of 12 pair(s) no path's trace takes, each on a covering route: UndoLaptop:undoLaptopPutOff, UndoLaptop:reask, ReleaseDesk:releaseDeskPutOff, ReleaseDesk:reask, ReverseContract:reverseContractPutOff, ReverseContract:reask
(the paths a deadline ends, the timers shortened:)
PASS       team-preparation-ask-model-deadline-passed-late-team-unconfirmed (cancelled)
PASS       team-preparation-give-contract-deadline-passed-late-given-team-unconfirmed (cancelled)
PASS       team-preparation-order-laptop-deadline-passed-late-team-unconfirmed (cancelled)
PASS       team-preparation-prepare-desk-deadline-passed-late-team-unconfirmed (cancelled)
PASS       team-preparation-register-contract-deadline-passed-late-team-unconfirmed (cancelled)
PASS       tell-manager-cancel-asked (cancelled)
PASS       tell-manager-manager-told (complete)
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the waits pass at once: every path no deadline ends;
- the forms' deadlines pass too: `tell-manager-cancel-asked`, `tell-manager-manager-told`, `team-preparation-order-laptop-deadline-passed-late-team-unconfirmed`, `team-preparation-ask-model-deadline-passed-late-team-unconfirmed`, `team-preparation-prepare-desk-deadline-passed-late-team-unconfirmed`, `team-preparation-give-contract-deadline-passed-late-given-team-unconfirmed`, `team-preparation-register-contract-deadline-passed-late-team-unconfirmed`.

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
COVER   Onboarding/Escalate: no generated path sends dateMoved (a path made for it stops: AllConfirmed sends allConfirmed, not teamUnconfirmed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
EVENT   Onboarding/RatingCheck: goodRating → the end complete: sent as complete
EVENT   Onboarding/FollowUp: followUpHeld → the end complete: sent as complete
EVENT   Onboarding/UndoTeams: partsUndone → the end cancelled: sent as cancelled
EVENT   TeamPreparation/OrderLaptopLate: confirmTimeUp → the end notConfirmed: sent as notConfirmed
EVENT   TeamPreparation/AskModelLate: confirmTimeUp → the end notConfirmed: sent as notConfirmed
EVENT   TeamPreparation/PrepareDeskLate: confirmTimeUp → the end notConfirmed: sent as notConfirmed
EVENT   TeamPreparation/GiveContractLate: confirmTimeUp → the end notConfirmed: sent as notConfirmed
EVENT   TeamPreparation/RegisterContractLate: confirmTimeUp → the end notConfirmed: sent as notConfirmed
EVENT   UndoPreparation/UndoLaptop: undoLaptopDone → the end undone: sent as undone
EVENT   UndoPreparation/ReleaseDesk: releaseDeskDone → the end undone: sent as undone
EVENT   UndoPreparation/ReverseContract: reverseContractDone → the end undone: sent as undone
```

## Findings

- contested `D5:TeamPreparation/Laptop`: "Laptop" shares 1 cells inside and declares 1 outputs and 6 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells The writer's reason: the phase holds a loop of the source, whose steps belong together
- contested `cover:Onboarding/Escalate`: no generated path sends dateMoved (a path made for it stops: AllConfirmed sends allConfirmed, not teamUnconfirmed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen The writer's reason: The route is there: a team whose time is up makes AllConfirmed send teamUnconfirmed, and Escalate then sends dateMoved to ReckonDates. The path made for it plays the children as confirming, because a team can stop unconfirmed only by its deadline since the owner had a turned-down form stay open; letting a refusal end the team's part would give the path but go against that answer.
- unchecked `needed:Onboarding`: parameter laptop of TeamPreparation (PrepareTeams → TeamPreparation/WhichTeam): no path checks it where it is used
- unchecked `needed:Onboarding`: parameter contractFile of TeamPreparation (PrepareTeams → TeamPreparation/ContractAttached): no path checks it where it is used
- unchecked `needed:Onboarding`: parameter owner of UndoPreparation (UndoTeams → UndoPreparation/WhoseWork): no path checks it where it is used

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `complete` | `complete` | the shortest route to the end `complete` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `return-request-cancel-asked` | `cancelled` | `ReturnRequest` sends `cancelAsked` back to `UndoTeams` once |
| `complete-request-completed-once` | `complete` | `CompleteRequest` sends `completed` back to `Completeness` once |
| `write-email-cancel-asked` | `cancelled` | `WriteEmail` sends `cancelAsked` back to `UndoTeams` once |
| `send-email-cancel-asked` | `cancelled` | `SendEmail` sends `cancelAsked` back to `UndoTeams` once |
| `tell-manager-cancel-asked` | `cancelled` | `TellManager` sends `cancelAsked` back to `UndoTeams` once |
| `assign-buddy-cancel-asked` | `cancelled` | `AssignBuddy` sends `cancelAsked` back to `UndoTeams` once |
| `replace-buddy-buddy-replaced-once` | `complete` | `ReplaceBuddy` sends `buddyReplaced` back to `MeetHire` once |
| `replace-buddy-replacement-put-off` | `complete` | `ReplaceBuddy` sends `replacementPutOff` back to `ReplaceBuddy` twice, the second round with the same answers |
| `answer-survey-survey-put-off` | `complete` | `AnswerSurvey` sends `surveyPutOff` back to `AnswerSurvey` twice, the second round with the same answers |
| `follow-up-follow-up-put-off` | `complete` | `FollowUp` sends `followUpPutOff` back to `FollowUp` twice, the second round with the same answers |
| `fill-request-cancel-asked` | `cancelled` | `FillRequest` is cancelled: `cancelAsked` |
| `prepare-teams-cancel-asked` | `cancelled` | `PrepareTeams` is cancelled: `cancelAsked` (speculative) |
| `send-time-cancel-asked` | `cancelled` | `SendTime` is cancelled: `cancelAsked` |
| `complete-request-cancelled` | `cancelled` | `CompleteRequest` sends `cancelled`, declined |
| `review-email-changes-asked` | `complete` | `ReviewEmail` sends `changesAsked`, declined |
| `tell-manager-manager-told` | `complete` | `TellManager` sends `managerTold` |
| `assign-buddy-buddy-assigned` | `complete` | `AssignBuddy` sends `buddyAssigned` |
| `completeness-incomplete-arm-4` | `complete` | `Completeness` sends `incomplete` by the arm 4 of its condition: `vars.startDate == ""` |
| `email-rounds-twice` | `cancelled` | loop `emailRounds` taken twice, then left before its bound |
| `team-preparation-order-laptop-cannot-confirm-twice` | `complete` | one TeamPreparation: `OrderLaptop` sends `cannotConfirm` back to `OrderLaptop` twice, on the route of `complete` |
| `team-preparation-ask-model-cannot-confirm-twice` | `complete` | one TeamPreparation: `AskModel` sends `cannotConfirm` back to `AskModel` twice, on the route of `complete` |
| `team-preparation-prepare-desk-cannot-confirm-twice` | `complete` | one TeamPreparation: `PrepareDesk` sends `cannotConfirm` back to `PrepareDesk` twice, on the route of `complete` |
| `team-preparation-give-contract-cannot-confirm-twice-given` | `complete` | one TeamPreparation: `GiveContract` sends `cannotConfirm` back to `GiveContract` twice, on the route of `complete` with {"contractFile":""} |
| `team-preparation-register-contract-cannot-confirm-twice` | `complete` | one TeamPreparation: `RegisterContract` sends `cannotConfirm` back to `RegisterContract` twice, on the route of `complete` |
| `team-preparation-ask-model-wait-picked` | `complete` | one TeamPreparation: `AskModel` sends `waitPicked`, on the route of `complete` |
| `email-rounds-bound-went-as-it-stood` | `cancelled` | loop `emailRounds` taken 2 time(s), then `roundsSpent`; there `HowItWent` sends `wentAsItStood` |
| `fill-request-requested-sets-2-incomplete` | `cancelled` | `FillRequest` sets `newHire` where not `has(answer.newHire)`, `jobRole` where not `has(answer.jobRole)`, `team` where not `has(answer.team)`, `startDate` where not `has(answer.startDate)` and 3 more; there `Completeness` sends `incomplete` |
| `complete-request-completed-sets-incomplete` | `cancelled` | `CompleteRequest` sets `newHire` where not `has(answer.newHire) && trim(answer.newHire) != ""`, `jobRole` where not `has(answer.jobRole) && trim(answer.jobRole) != ""`, `team` where not `has(answer.team) && trim(answer.team) != ""`, `startDate` where not `has(answer.startDate) && trim(answer.startDate) != ""` and 1 more; there `Completeness` sends `incomplete` |
| `team-preparation-order-laptop-deadline-passed-late-team-unconfirmed` | `cancelled` | one TeamPreparation: `OrderLaptop`'s deadline passes, on the route of `complete`; there `AllConfirmed` sends `teamUnconfirmed` |
| `team-preparation-ask-model-deadline-passed-late-team-unconfirmed` | `cancelled` | one TeamPreparation: `AskModel`'s deadline passes, on the route of `complete`; there `AllConfirmed` sends `teamUnconfirmed` |
| `team-preparation-prepare-desk-deadline-passed-late-team-unconfirmed` | `cancelled` | one TeamPreparation: `PrepareDesk`'s deadline passes, on the route of `complete`; there `AllConfirmed` sends `teamUnconfirmed` |
| `team-preparation-give-contract-deadline-passed-late-given-team-unconfirmed` | `cancelled` | one TeamPreparation: `GiveContract`'s deadline passes, on the route of `complete` with {"contractFile":""}; there `AllConfirmed` sends `teamUnconfirmed` |
| `team-preparation-register-contract-deadline-passed-late-team-unconfirmed` | `cancelled` | one TeamPreparation: `RegisterContract`'s deadline passes, on the route of `complete`; there `AllConfirmed` sends `teamUnconfirmed` |
| `send-time-cancel-asked-asked-again` | `cancelled` | `SendTime` is cancelled: `cancelAsked`; asked again first (a needed answer left blank, a cancel declined): `WriteEmail`, `SendTime` (speculative) |
| `fill-request-cancel-asked-asked-again` | `cancelled` | `FillRequest` is cancelled: `cancelAsked`; asked again first (a needed answer left blank, a cancel declined): `FillRequest` (speculative) |
| `complete-request-cancelled-asked-again` | `cancelled` | `CompleteRequest` sends `cancelled`, declined; asked again first (a needed answer left blank, a cancel declined): `ReturnRequest` (speculative) |

Notes:
- no writer of unconfirmed before it is read
- no writer of newHire before it is read
- no writer of jobRole before it is read
- no writer of team before it is read
- no writer of startDate before it is read
- no writer of laptop before it is read
- no writer of emailVerdict before it is read
- path escalate-date-moved dropped: not realizable by the generated data (AllConfirmed sends allConfirmed, not teamUnconfirmed)
- path escalate-date-moved-once dropped: not realizable by the generated data (AllConfirmed sends allConfirmed, not teamUnconfirmed)
- path escalate-head-cancelled dropped: not realizable by the generated data (AllConfirmed sends allConfirmed, not teamUnconfirmed)
- path escalate-head-cancelled-2 dropped: not realizable by the generated data (AllConfirmed sends allConfirmed, not teamUnconfirmed)
- path completeness-incomplete-arm-1 dropped: not realizable by the generated data (FillRequest sends reask, not requested)
- path completeness-incomplete-arm-2 dropped: not realizable by the generated data (FillRequest sends reask, not requested)
- path completeness-incomplete-arm-3 dropped: not realizable by the generated data (FillRequest sends reask, not requested)
- path team-preparation-give-contract-deadline-passed-late dropped: not realizable by the generated data (PrepareTeams: TeamPreparation never sends GiveContract:deadlinePassed)
- path team-preparation-register-contract-deadline-passed-late-given dropped: not realizable by the generated data (AllConfirmed sends teamUnconfirmed, not allConfirmed)
- path team-preparation-order-laptop-late-not-confirmed dropped: not realizable by the generated data (PrepareTeams: TeamPreparation never sends OrderLaptopLate:notConfirmed)
- path team-preparation-ask-model-late-not-confirmed dropped: not realizable by the generated data (PrepareTeams: TeamPreparation never sends AskModelLate:notConfirmed)
- path team-preparation-prepare-desk-late-not-confirmed dropped: not realizable by the generated data (PrepareTeams: TeamPreparation never sends PrepareDeskLate:notConfirmed)
- path team-preparation-give-contract-late-not-confirmed dropped: not realizable by the generated data (PrepareTeams: TeamPreparation never sends GiveContractLate:notConfirmed)
- path team-preparation-give-contract-late-not-confirmed-given dropped: not realizable by the generated data (PrepareTeams: TeamPreparation never sends GiveContractLate:notConfirmed)
- path team-preparation-register-contract-late-not-confirmed dropped: not realizable by the generated data (PrepareTeams: TeamPreparation never sends RegisterContractLate:notConfirmed)
- path team-preparation-register-contract-late-not-confirmed-given dropped: not realizable by the generated data (PrepareTeams: TeamPreparation never sends RegisterContractLate:notConfirmed)
- path undo-preparation-undo-laptop-undo-laptop-put-off-twice dropped: not realizable by the generated data (UndoTeams: a child never sends UndoLaptop:undoLaptopPutOff)
- path undo-preparation-release-desk-release-desk-put-off-twice dropped: not realizable by the generated data (UndoTeams: a child never sends ReleaseDesk:releaseDeskPutOff)
- path undo-preparation-reverse-contract-reverse-contract-put-off-twice dropped: not realizable by the generated data (UndoTeams: a child never sends ReverseContract:reverseContractPutOff)
- path undo-preparation-undo-laptop-undo-laptop-put-off dropped: not realizable by the generated data (UndoTeams: a child never sends UndoLaptop:undoLaptopPutOff)
- path undo-preparation-release-desk-release-desk-put-off dropped: not realizable by the generated data (UndoTeams: a child never sends ReleaseDesk:releaseDeskPutOff)
- path undo-preparation-reverse-contract-reverse-contract-put-off dropped: not realizable by the generated data (UndoTeams: a child never sends ReverseContract:reverseContractPutOff)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `offerWithdrawn` | Who records that the offer is withdrawn? | People Ops records it. Whoever hears of the withdrawal first, including the hiring manager, tells People Ops. | assume | Onboarding.cancel (role people ops, message) |
| `reviewLate` | What happens when the manager has not reviewed the welcome email by the day it goes out? | It goes out as it stands and People Ops tells the manager. The text fixes the send date ("three working days before the start date") and already has People Ops send the email "as it stands" and tell the manager when the review rounds run out. | assume | Onboarding/ReviewEmail deadline reviewOverdue, then HowItWent and TellManager |
| `teamCannot` | What happens when a team, or someone it asks, says before the deadline that it cannot confirm? | It stays open until five working days before the start date, then is escalated to the Head of People if still unconfirmed. This follows the text's trigger ("has not confirmed five working days before the start date") and leaves time for the problem to be fixed, as when IT waits for stock or Payroll asks for a missing contract. | assume | TeamPreparation: cannotConfirm of each form reopens it; only its deadline confirmTimeUp ends notConfirmed, which Onboarding/Escalate follows |
| `noSurvey` | What happens when the new hire does not want to answer the survey? | The survey stays open and is asked again. The text says "the onboarding is complete when the survey is in and, if needed, the follow-up is held", so it is not complete without the survey. | fact | Onboarding/AnswerSurvey: surveyPutOff asks again |
| `buddyAbsent` | What happens when the buddy cannot meet the new hire on day one? | People Ops assigns another buddy from the team. The point of the step is that someone meets the new hire on day one, and the text already has People Ops assign one when none is named. | assume | Onboarding/MeetHire notMet leads to ReplaceBuddy, then MeetHire again |
| `undoWork` | Must the teams undo their work (laptop, accounts, desk, contract) when the onboarding is cancelled? | Yes, each team that confirmed is asked to undo its part: accounts disabled, laptop returned to stock or its order cancelled, badge and desk released, contract registration reversed. This is common practice, not stated in the text: no competent owner would leave accounts or a badge active for someone who is not joining. | fact | Onboarding/UndoTeams, before the end cancelled, and the process UndoPreparation |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- The next working day is taken as one day later, a weekend day included: A wait has only a fixed length and nothing gives the present time to reckon the weekday from; IT's form then simply stays open until IT is back at work. (source: "waiting means IT tries again the next working day")
- A wait for stock that crosses the confirmation deadline is escalated when the day is over, up to one day late: A wait step carries no deadline of its own; the form after it finds the deadline past and stops at once. (source: "If any of the three teams has not confirmed five working days before the start date, People Ops escalates to the Head of People")
- The forms for the buddy, the manager and the new hire go to those roles, naming the person in the message: A form can address a role only, not the one person named in the request. (source: "On day one, the buddy (named by the manager in the request) meets the new hire")
- No generated path plays the Head of People moving the start date: The route is there: a team whose time is up makes AllConfirmed send teamUnconfirmed, and Escalate then sends dateMoved to ReckonDates. The path made for it plays the children as confirming, because a team can stop unconfirmed only by its deadline since the owner had a turned-down form stay open; letting a refusal end the team's part would give the path but go against that answer. (source: "who either moves the start date (and the process continues with the new date)")
- Onboarding: a cancel turned down in PrepareTeams is not offered again there: to offer it anew the step would start over: its children stopped, its timer from the beginning; the next step that waits offers it

## Assumptions and ambiguities

- Working days are Monday to Friday, public holidays not counted out, and days begin at midnight UTC: The source names no calendar and no time zone.
- The end of the week is Friday 15:00 UTC of the week of day one: The source gives no hour. (source: "At the end of the week")
- The signed contract is attached, if at all, to the onboarding request: The source says it may not be attached without saying to what; the request is the only thing handed in before. (source: "if it is not attached")
- The Head of People moves the start date to a later one only: An earlier date would leave the open teams even less time. (source: "moves the start date")
- After a moved date only the teams that had not confirmed are asked again: The process continues with the new date; what is confirmed (a laptop, a desk, a registered contract) stands. (source: "the process continues with the new date")
- A manager turning the review down counts as a round of changes: They did not approve, and the bound of two rounds still lets the email go out. (source: "asks for changes")
- A manager who gives up the request ends the onboarding as cancelled: It is the source's only end that is not complete. (source: "The hiring manager fills in the onboarding request: the new hire's name, role, team, start date and laptop choice (Mac or Linux)")
- A buddy is assigned before day one: The buddy has to be known to meet the new hire on the day. (source: "If no buddy was named, People Ops assigns one from the team")

## Out of scope

- That the checklist is used for every new employee: Each run is the onboarding of one new hire; starting one per employee is up to the managers. (source: "Use this checklist for every new employee from the signed offer to the end of their first week")

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 3084 lines of JSON; 3 process(es), 46 leaves (0 agent), 54 states with composites;
- library: 48 generated files, 14677 lines; 38 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Onboarding
sequenceDiagram
  participant Onboarding as Onboarding
  actor role_hiring_manager as hiring manager
  actor role_people_ops as people ops
  participant Shared as Run's shared data
  participant UndoPreparation as UndoPreparation
  actor role_it as it
  actor role_facilities as facilities
  actor role_payroll as payroll
  participant TeamPreparation as TeamPreparation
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
  Note over Onboarding: again: CompleteRequest —completed→ Completeness
  Shared-->>Onboarding: UndoTeams reads confirmed/*.txt
  loop each item of constants.teams
    Onboarding->>+UndoPreparation: UndoTeams spawns UndoPreparation (owner, newHire, confirmation)
      UndoPreparation->>role_it: UndoLaptop: asks undoLaptop
      role_it-->>UndoPreparation: answers undoLaptop
      UndoPreparation->>role_facilities: ReleaseDesk: asks releaseDesk
      role_facilities-->>UndoPreparation: answers releaseDesk
      UndoPreparation->>role_payroll: ReverseContract: asks reverseContract
      role_payroll-->>UndoPreparation: answers reverseContract
    UndoPreparation-->>-Onboarding: undone (UndoTeams joins)
  end
  Note over Onboarding: Preparation
  Onboarding->>role_people_ops: PrepareTeams: asks withdrawPrepareTeams
  role_people_ops-->>Onboarding: answers withdrawPrepareTeams
  Shared-->>Onboarding: PrepareTeams reads confirmed/*.txt
  Shared-->>Onboarding: PrepareTeams reads confirmed/facilities.txt
  Shared-->>Onboarding: PrepareTeams reads confirmed/it.txt
  Shared-->>Onboarding: PrepareTeams reads confirmed/payroll.txt
  Shared-->>Onboarding: PrepareTeams reads handed/it.txt
  Shared-->>Onboarding: PrepareTeams reads handed/payroll.txt
  loop each item of constants.teams
    Onboarding->>+TeamPreparation: PrepareTeams spawns TeamPreparation (owner, newHire, jobRole, team, startDate, laptop, contractFile, confirmBy)
      Note over TeamPreparation: Laptop
      TeamPreparation->>role_it: OrderLaptop: asks orderLaptop
      role_it-->>TeamPreparation: answers orderLaptop
      TeamPreparation->>role_hiring_manager: AskModel: asks askModel
      role_hiring_manager-->>TeamPreparation: answers askModel
      TeamPreparation->>Shared: KeepModel writes handed/*.txt
      Note over TeamPreparation: again: KeepModel —modelKept→ OrderLaptop
      Note over TeamPreparation: again: NextDay —nextDayCame→ OrderLaptop
      TeamPreparation->>role_facilities: PrepareDesk: asks prepareDesk
      role_facilities-->>TeamPreparation: answers prepareDesk
      TeamPreparation->>Shared: Confirm writes confirmed/*.txt
      TeamPreparation->>role_people_ops: GiveContract: asks giveContract
      role_people_ops-->>TeamPreparation: answers giveContract
      TeamPreparation->>role_payroll: RegisterContract: asks registerContract
      role_payroll-->>TeamPreparation: answers registerContract
      TeamPreparation->>Shared: KeepContract writes handed/*.txt
      Note over TeamPreparation: again: PrepareDesk —facilitiesConfirmed→ Confirm
      Note over TeamPreparation: again: RegisterContract —payrollConfirmed→ Confirm
      Note over TeamPreparation: again: KeepContract —contractKept→ RegisterContract
    TeamPreparation-->>-Onboarding: confirmed | notConfirmed (PrepareTeams joins)
  end
  Onboarding->>role_head_of_people: Escalate: asks escalate
  role_head_of_people-->>Onboarding: answers escalate
  Onboarding->>role_people_ops: Escalate: asks withdrawEscalate
  role_people_ops-->>Onboarding: answers withdrawEscalate
  Note over Onboarding: again: Escalate —dateMoved→ ReckonDates
  Note over Onboarding: WelcomeEmail
  Onboarding->>role_people_ops: WriteEmail: asks writeEmail
  role_people_ops-->>Onboarding: answers writeEmail
  Onboarding->>role_hiring_manager: ReviewEmail: asks reviewEmail
  role_hiring_manager-->>Onboarding: answers reviewEmail
  Onboarding->>role_people_ops: ReviewEmail: asks withdrawReviewEmail
  role_people_ops-->>Onboarding: answers withdrawReviewEmail
  Note over Onboarding: again: ReviewEmail —changesAsked→ WriteEmail
  Onboarding->>role_people_ops: SendTime: asks withdrawSendTime
  role_people_ops-->>Onboarding: answers withdrawSendTime
  Onboarding->>role_people_ops: SendEmail: asks sendEmail
  role_people_ops-->>Onboarding: answers sendEmail
  Onboarding->>role_people_ops: TellManager: asks tellManager
  role_people_ops-->>Onboarding: answers tellManager
  Onboarding->>role_people_ops: AssignBuddy: asks assignBuddy
  role_people_ops-->>Onboarding: answers assignBuddy
  Onboarding->>role_people_ops: DayOne: asks withdrawDayOne
  role_people_ops-->>Onboarding: answers withdrawDayOne
  Onboarding->>role_buddy: MeetHire: asks meetHire
  role_buddy-->>Onboarding: answers meetHire
  Onboarding->>role_people_ops: ReplaceBuddy: asks replaceBuddy
  role_people_ops-->>Onboarding: answers replaceBuddy
  Note over Onboarding: Survey
  Onboarding->>role_new_hire: AnswerSurvey: asks answerSurvey
  role_new_hire-->>Onboarding: answers answerSurvey
  Onboarding->>role_people_ops: FollowUp: asks followUp
  role_people_ops-->>Onboarding: answers followUp
  Note over Onboarding: again: Preparation —cancelAsked→ UndoTeams
  Note over Onboarding: again: Preparation —headCancelled→ UndoTeams
  Note over Onboarding: again: WelcomeEmail —cancelAsked→ UndoTeams
  Note over Onboarding: again: WelcomeEmail —roundsSpent→ SendTime
  Note over Onboarding: again: WelcomeEmail —reviewOverdue→ SendTime
  Note over Onboarding: again: SendTime —cancelAsked→ UndoTeams
  Note over Onboarding: again: SendEmail —cancelAsked→ UndoTeams
  Note over Onboarding: again: TellManager —managerTold→ BuddyNamed
  Note over Onboarding: again: TellManager —cancelAsked→ UndoTeams
  Note over Onboarding: again: AssignBuddy —buddyAssigned→ DayOne
  Note over Onboarding: again: AssignBuddy —cancelAsked→ UndoTeams
  Note over Onboarding: again: DayOne —cancelAsked→ UndoTeams
  Note over Onboarding: again: ReplaceBuddy —buddyReplaced→ MeetHire
```

