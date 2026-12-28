# RESULT

Verified with stand-ins, no real agent tried: 2 process(es) compiled by the Formalize3 compiler from `model.json` (2852 lines) into 53 files (17211 lines). 45 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Onboarding, TeamPreparation
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Onboarding 65 pairs, 25 covering routes; TeamPreparation 31 pairs, 14 covering routes; 8 ms)
cases: ok (37 table leaves, 13920 cases, 31 from cases.json; 2 events produced only with route data; 497 ms)
  paths-needed: 35 crossings, 33 covered, 2 no path checks; keep 1 of 39 paths: team-preparation-next-day-unconfirmed-elsewhere
  NEEDED      Onboarding: parameter laptopChoice of TeamPreparation (Teams → TeamPreparation/ByTeam): no path checks it where it is used
  NEEDED      Onboarding: parameter contractGiven of TeamPreparation (Teams → TeamPreparation/ByTeam): no path checks it where it is used
  branches: 7 decision branches, 7 taken by a path
PASS       arrange-meeting-arranged (complete)
PASS       arrange-meeting-not-arranged (complete)
PASS       as-given (complete)
PASS       assign-buddy-assigned (complete)
PASS       assign-buddy-cancelled (cancelled)
PASS       cancelled (cancelled)
PASS       change-rounds-bound (complete)
PASS       change-rounds-twice (cancelled)
PASS       chase-survey-chased (complete)
PASS       chase-survey-not-chased (complete)
PASS       check-request-cancelled (cancelled)
PASS       complete-request-cancelled-asked-again (cancelled)
PASS       complete-request-cancelled (cancelled)
PASS       complete-request-completed-sets-2-no-buddy (cancelled)
PASS       complete-request-completed-sets (complete)
PASS       complete-request-completed (complete)
PASS       complete (complete)
PASS       follow-up-not-held (complete)
PASS       head-decides-cancelled-2 (cancelled)
PASS       head-decides-cancelled (cancelled)
PASS       request-cancelled-asked-again (cancelled)
PASS       request-cancelled (cancelled)
PASS       review-welcome-cancelled (cancelled)
PASS       send-cancelled (cancelled)
PASS       send-time-cancelled-asked-again (cancelled)
PASS       send-time-cancelled (cancelled)
PASS       team-preparation-attach-contract-unconfirmed-elsewhere (complete)
PASS       team-preparation-next-day-tried-again-twice (complete)
PASS       team-preparation-next-day-unconfirmed-elsewhere (complete)
PASS       team-preparation-prepare-desk-unconfirmed-elsewhere (complete)
PASS       team-preparation-register-contract-file-asked (complete)
PASS       team-preparation-register-contract-unconfirmed-elsewhere (complete)
PASS       team-preparation-stock-choice-other-picked (complete)
PASS       team-preparation-stock-choice-unconfirmed-elsewhere (complete)
PASS       teams-cancelled (cancelled)
PASS       tell-teams-cancelled (cancelled)
PASS       tell-teams-teams-told-once (complete)
PASS       write-welcome-cancelled (cancelled)
PASS       write-welcome-written-sets-2 (complete)
AMBIGUOUS  cancelled: its checks also pass on request-cancelled-asked-again (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  complete: its checks also pass on team-preparation-register-contract-file-asked (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
  unproved  Onboarding: 14 of 65 pair(s) no path's trace takes, each on a covering route: RequestStage/CompleteRequest:reask, Preparation/Teams:childFailed, Preparation/HeadDecides:reask, Welcome/ReviewWelcome:reask, Preparation/TellTeams:reask, Send:reask, FirstDay/DayOne:cancelled, FirstDay/DayOne:reask, FirstDay/AssignBuddy:reask, FirstDay/Meet:reask, FirstDay/ArrangeMeeting:reask, SurveyStage/Survey:reask …
  unproved  TeamPreparation: 10 of 31 pair(s) no path's trace takes, each on a covering route: Equipment/OrderLaptop:reask, PrepareDesk:reask, Contract/RegisterContract:reask, Equipment/StockChoice:deadlinePassed2, Equipment/StockChoice:reask, Contract/AttachContract:reask, Equipment/NextDay:deadlinePassed2, Equipment/NextDay:reask, Equipment/StockChoiceLate:unconfirmed, Equipment/NextDayLate:unconfirmed
(the paths a deadline ends, the timers shortened:)
PASS       team-preparation-attach-contract-unconfirmed-late-elsewhere (complete)
PASS       team-preparation-next-day-deadline-passed2-late-elsewhere (complete)
PASS       team-preparation-order-laptop-unconfirmed-late-elsewhere (complete)
PASS       team-preparation-prepare-desk-unconfirmed-late-elsewhere (complete)
PASS       team-preparation-register-contract-unconfirmed-late-elsewhere (complete)
PASS       team-preparation-stock-choice-deadline-passed2-late-elsewhere (complete)
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the waits pass at once: every path no deadline ends;
- the forms' deadlines pass too: `team-preparation-order-laptop-unconfirmed-late-elsewhere`, `team-preparation-stock-choice-deadline-passed2-late-elsewhere`, `team-preparation-next-day-deadline-passed2-late-elsewhere`, `team-preparation-prepare-desk-unconfirmed-late-elsewhere`, `team-preparation-register-contract-unconfirmed-late-elsewhere`, `team-preparation-attach-contract-unconfirmed-late-elsewhere`.

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   TeamPreparation/OrderLaptop: deadlinePassed → the end unconfirmed: sent as unconfirmed
EVENT   TeamPreparation/PrepareDesk: deadlinePassed → the end unconfirmed: sent as unconfirmed
EVENT   TeamPreparation/RegisterContract: deadlinePassed → the end unconfirmed: sent as unconfirmed
EVENT   TeamPreparation/AttachContract: deadlinePassed → the end unconfirmed: sent as unconfirmed
EVENT   TeamPreparation/StockChoiceLate: deadlinePassed → the end unconfirmed: sent as unconfirmed
EVENT   TeamPreparation/NextDayLate: deadlinePassed → the end unconfirmed: sent as unconfirmed
```

## Findings

- unchecked `needed:Onboarding`: parameter laptopChoice of TeamPreparation (Teams → TeamPreparation/ByTeam): no path checks it where it is used
- unchecked `needed:Onboarding`: parameter contractGiven of TeamPreparation (Teams → TeamPreparation/ByTeam): no path checks it where it is used

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `complete` | `complete` | the shortest route to the end `complete` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `change-rounds-bound` | `complete` | loop `changeRounds` taken 2 time(s), then `roundsSpent` |
| `complete-request-completed` | `complete` | `CompleteRequest` sends `completed` back to `CheckRequest` twice, the second round with the same answers |
| `tell-teams-teams-told-once` | `complete` | `TellTeams` sends `teamsTold` back to `Plan` once |
| `assign-buddy-assigned` | `complete` | `AssignBuddy` sends `assigned` back to `DayOne` once |
| `arrange-meeting-arranged` | `complete` | `ArrangeMeeting` sends `arranged` back to `Meet` twice, the second round with the same answers |
| `arrange-meeting-not-arranged` | `complete` | `ArrangeMeeting` sends `notArranged` back to `ArrangeMeeting` twice, the second round with the same answers |
| `chase-survey-chased` | `complete` | `ChaseSurvey` sends `chased` back to `Survey` twice, the second round with the same answers |
| `chase-survey-not-chased` | `complete` | `ChaseSurvey` sends `notChased` back to `ChaseSurvey` twice, the second round with the same answers |
| `follow-up-not-held` | `complete` | `FollowUp` sends `notHeld` back to `FollowUp` twice, the second round with the same answers |
| `request-cancelled` | `cancelled` | `Request` is cancelled: `cancelled` |
| `teams-cancelled` | `cancelled` | `Teams` is cancelled: `cancelled` (speculative) |
| `send-time-cancelled` | `cancelled` | `SendTime` is cancelled: `cancelled` |
| `check-request-cancelled` | `cancelled` | `CheckRequest` sends `cancelled`, declined |
| `complete-request-cancelled` | `cancelled` | `CompleteRequest` sends `cancelled`, declined |
| `head-decides-cancelled` | `cancelled` | `HeadDecides` sends `cancelled` |
| `head-decides-cancelled-2` | `cancelled` | `HeadDecides` sends `cancelled`, declined |
| `tell-teams-cancelled` | `cancelled` | `TellTeams` sends `cancelled`, declined |
| `write-welcome-cancelled` | `cancelled` | `WriteWelcome` sends `cancelled`, declined |
| `review-welcome-cancelled` | `cancelled` | `ReviewWelcome` sends `cancelled`, declined |
| `send-cancelled` | `cancelled` | `Send` sends `cancelled`, declined |
| `assign-buddy-cancelled` | `cancelled` | `AssignBuddy` sends `cancelled`, declined |
| `complete-request-completed-sets` | `complete` | `CompleteRequest` sets `buddy` where `has(answer.buddy)`, `contractFile` where `has(answer.contractFile)` |
| `write-welcome-written-sets-2` | `complete` | `WriteWelcome` sets `otherWords` where not `has(answer.otherWords)` |
| `change-rounds-twice` | `cancelled` | loop `changeRounds` taken twice, then left before its bound |
| `team-preparation-next-day-tried-again-twice` | `complete` | one TeamPreparation: `NextDay` sends `triedAgain` back to `OrderLaptop` twice, on the route of `complete` |
| `team-preparation-order-laptop-unconfirmed-late-elsewhere` | `complete` | one TeamPreparation: `OrderLaptop`'s deadline passes, on the route of `tell-teams-teams-told` |
| `team-preparation-stock-choice-other-picked` | `complete` | one TeamPreparation: `StockChoice` sends `otherPicked`, on the route of `complete` |
| `team-preparation-stock-choice-unconfirmed-elsewhere` | `complete` | one TeamPreparation: `StockChoice` sends `unconfirmed`, on the route of `tell-teams-teams-told` |
| `team-preparation-stock-choice-deadline-passed2-late-elsewhere` | `complete` | one TeamPreparation: `StockChoice`'s deadline passes, on the route of `tell-teams-teams-told` |
| `team-preparation-next-day-unconfirmed-elsewhere` | `complete` | one TeamPreparation: `NextDay` sends `unconfirmed`, on the route of `tell-teams-teams-told` |
| `team-preparation-next-day-deadline-passed2-late-elsewhere` | `complete` | one TeamPreparation: `NextDay`'s deadline passes, on the route of `tell-teams-teams-told` |
| `team-preparation-prepare-desk-unconfirmed-elsewhere` | `complete` | one TeamPreparation: `PrepareDesk` sends `unconfirmed`, on the route of `tell-teams-teams-told` |
| `team-preparation-prepare-desk-unconfirmed-late-elsewhere` | `complete` | one TeamPreparation: `PrepareDesk`'s deadline passes, on the route of `tell-teams-teams-told` |
| `team-preparation-register-contract-file-asked` | `complete` | one TeamPreparation: `RegisterContract` sends `fileAsked`, on the route of `complete` |
| `team-preparation-register-contract-unconfirmed-elsewhere` | `complete` | one TeamPreparation: `RegisterContract` sends `unconfirmed`, on the route of `tell-teams-teams-told` |
| `team-preparation-register-contract-unconfirmed-late-elsewhere` | `complete` | one TeamPreparation: `RegisterContract`'s deadline passes, on the route of `tell-teams-teams-told` |
| `team-preparation-attach-contract-unconfirmed-elsewhere` | `complete` | one TeamPreparation: `AttachContract` sends `unconfirmed`, on the route of `tell-teams-teams-told` |
| `team-preparation-attach-contract-unconfirmed-late-elsewhere` | `complete` | one TeamPreparation: `AttachContract`'s deadline passes, on the route of `tell-teams-teams-told` |
| `complete-request-completed-sets-2-no-buddy` | `cancelled` | `CompleteRequest` sets `buddy` where not `has(answer.buddy)`, `contractFile` where not `has(answer.contractFile)`; there `HasBuddy` sends `noBuddy` |
| `as-given` | `complete` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `send-time-cancelled-asked-again` | `cancelled` | `SendTime` is cancelled: `cancelled`; asked again first (a needed answer left blank, a cancel declined): `WriteWelcome`, `SendTime` (speculative) |
| `request-cancelled-asked-again` | `cancelled` | `Request` is cancelled: `cancelled`; asked again first (a needed answer left blank, a cancel declined): `Request` (speculative) |
| `complete-request-cancelled-asked-again` | `cancelled` | `CompleteRequest` sends `cancelled`, declined; asked again first (a needed answer left blank, a cancel declined): `CheckRequest` (speculative) |

Notes:
- path request-requested-sets-2 dropped: not realizable by the generated data (CheckRequest sends reask, not requestComplete)
- path tell-teams-teams-told-none dropped: not realizable by the generated data (HeadDecides sends reask, not moved)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `withdrawnBy` | Who records that the offer was withdrawn, and so cancels the onboarding? | People Ops. They own the process, so they record the withdrawal and cancel the onboarding, whoever passes them the news. This is common practice; the text does not say who records it. | fact | Onboarding.cancel: People Ops may cancel at every waiting step before Meet. |
| `movedDate` | When the Head of People moves the start date, do the teams that had already confirmed confirm again? | No, only the teams that have not confirmed are asked again. The asset tag, desk number and registered contract carry over, so asking again would only add delay. Teams that had confirmed should be told the new date so they can update their records, and the welcome email uses the new date. | assume | Teams.skipIf spares the confirmed teams; NoticeDate and TellTeams tell them the new date; ComposeWelcome uses the new startDate. |
| `teamDeclines` | What happens when a team says before the deadline that it cannot do its part? | It counts as not confirmed and is escalated to the Head of People, who moves the start date or cancels. A team's refusal does not cancel the onboarding by itself. The text says "If any of the three teams has not confirmed five working days before the start date, People Ops escalates to the Head of People", so escalation must not wait for the other teams past that deadline. Escalating earlier, once the other teams are done, is fine. | fact | Every TeamPreparation form's decline and deadline end unconfirmed, which Teams sends to Escalate and HeadDecides; every step of a team that waits stops at confirmBy, NextDay included. |
| `afterDayOne` | What happens when, from day one on, the buddy does not meet the new hire, the survey is refused or the follow-up is not held? | It stays open until it is done, with People Ops following up. The text says "the onboarding is complete when the survey is in and, if needed, the follow-up is held", so it cannot count as complete without them. Withdrawal cancels only "at any point before day one". Making up a missed buddy meeting or reassigning the buddy is practice, not text. | fact | Meet, Survey and FollowUp have no route to cancelled: ArrangeMeeting and ChaseSurvey follow up and lead back, and FollowUp is asked again until held. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- IT itself says when the next working day has come, instead of a timer; the deadline to confirm still ends the wait.: A timer counts elapsed time: it cannot skip a weekend, and it could run past the deadline, which would hold the escalation up. (source: "waiting means IT tries again the next working day")
- The buddy's, the manager's and the new hire's forms go to their role, with the person's name in the message.: The model addresses roles, not one particular person. (source: "the buddy (named by the manager in the request) meets the new hire")
- Onboarding: a cancel turned down in Teams is not offered again there: to offer it anew the step would start over: its children stopped, its timer from the beginning; the next step that waits offers it

## Assumptions and ambiguities

- Working days are Monday to Friday, public holidays not taken out; times are 09:00 UTC, the survey's 15:00 UTC.: The source gives no calendar and no hours. (source: "three working days before the start date")
- The end of the first week is the Friday of the week the new hire starts in.: The source says only the end of the week. (source: "At the end of the week")
- The manager may attach the signed contract file to the request; its absence does not make the request incomplete.: The source does not say where the file is attached, and does not list it in the request. (source: "if it is not attached")
- People Ops assigns a missing buddy once the welcome email is out, before day one.: The buddy meets the new hire on day one, so must be known by then. (source: "If no buddy was named, People Ops assigns one from the team")
- The escalation, the notice to the manager and the notice of a new date are files composed from data; People Ops passes the two notices on.: Their content asks for no judgement of People Ops. (source: "tells the manager")
- A manager who turns the request or the review down, and a Head of People who turns the decision down, cancel the onboarding.: Cancelled is the only end the source names beside complete. (source: "or cancels the onboarding")
- A moved start date is later than the one it replaces.: It is moved to give a late team more time. (source: "moves the start date")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 2852 lines of JSON; 2 process(es), 37 leaves (0 agent), 46 states with composites;
- library: 53 generated files, 17211 lines; 45 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Onboarding
sequenceDiagram
  participant Onboarding as Onboarding
  actor role_hiring_manager as hiring-manager
  actor role_people_ops as people-ops
  participant Shared as Run's shared data
  participant TeamPreparation as TeamPreparation
  actor role_it as it
  actor role_facilities as facilities
  actor role_payroll as payroll
  actor role_head_of_people as head-of-people
  actor role_buddy as buddy
  actor role_new_hire as new-hire
  Note over Onboarding: RequestStage
  Onboarding->>role_hiring_manager: Request: asks request
  role_hiring_manager-->>Onboarding: answers request
  Onboarding->>role_people_ops: Request: asks withdrawRequest
  role_people_ops-->>Onboarding: answers withdrawRequest
  Onboarding->>role_people_ops: CheckRequest: asks checkRequest
  role_people_ops-->>Onboarding: answers checkRequest
  Onboarding->>role_hiring_manager: CompleteRequest: asks completeRequest
  role_hiring_manager-->>Onboarding: answers completeRequest
  Onboarding->>role_people_ops: CompleteRequest: asks withdrawCompleteRequest
  role_people_ops-->>Onboarding: answers withdrawCompleteRequest
  Note over Onboarding: again: CompleteRequest —completed→ CheckRequest
  Note over Onboarding: Preparation
  Onboarding->>role_people_ops: Teams: asks withdrawTeams
  role_people_ops-->>Onboarding: answers withdrawTeams
  Shared-->>Onboarding: Teams reads choices/it.md
  Shared-->>Onboarding: Teams reads choices/payroll.md
  Shared-->>Onboarding: Teams reads confirmations/*.md
  loop each item of constants.teams
    Onboarding->>+TeamPreparation: Teams spawns TeamPreparation (owner, hireName, jobRole, team, startDate, laptopChoice, contractGiven, confirmBy)
      Note over TeamPreparation: Equipment
      TeamPreparation->>role_it: OrderLaptop: asks orderLaptop
      role_it-->>TeamPreparation: answers orderLaptop
      TeamPreparation->>role_hiring_manager: StockChoice: asks stockChoice
      role_hiring_manager-->>TeamPreparation: answers stockChoice
      TeamPreparation->>Shared: KeepLaptop writes choices/*.md
      TeamPreparation->>role_it: NextDay: asks nextDay
      role_it-->>TeamPreparation: answers nextDay
      Note over TeamPreparation: again: KeepLaptop —laptopKept→ OrderLaptop
      Note over TeamPreparation: again: NextDay —triedAgain→ OrderLaptop
      TeamPreparation->>role_facilities: PrepareDesk: asks prepareDesk
      role_facilities-->>TeamPreparation: answers prepareDesk
      Note over TeamPreparation: Contract
      TeamPreparation->>role_payroll: RegisterContract: asks registerContract
      role_payroll-->>TeamPreparation: answers registerContract
      TeamPreparation->>role_people_ops: AttachContract: asks attachContract
      role_people_ops-->>TeamPreparation: answers attachContract
      TeamPreparation->>Shared: KeepContract writes choices/*.md
      Note over TeamPreparation: again: KeepContract —contractKept→ RegisterContract
      TeamPreparation->>Shared: Confirm writes confirmations/*.md
      Note over TeamPreparation: again: PrepareDesk —deskReady→ Confirm
      Note over TeamPreparation: again: Contract —registered→ Confirm
    TeamPreparation-->>-Onboarding: unconfirmed | confirmed (Teams joins)
  end
  Shared-->>Onboarding: Escalate reads confirmations/*.md
  Onboarding->>role_head_of_people: HeadDecides: asks headDecides
  role_head_of_people-->>Onboarding: answers headDecides
  Onboarding->>role_people_ops: HeadDecides: asks withdrawHeadDecides
  role_people_ops-->>Onboarding: answers withdrawHeadDecides
  Shared-->>Onboarding: NoticeDate reads confirmations/*.md
  Onboarding->>role_people_ops: TellTeams: asks tellTeams
  role_people_ops-->>Onboarding: answers tellTeams
  Note over Onboarding: again: TellTeams —teamsTold→ Plan
  Note over Onboarding: Welcome
  Onboarding->>role_people_ops: WriteWelcome: asks writeWelcome
  role_people_ops-->>Onboarding: answers writeWelcome
  Shared-->>Onboarding: ComposeWelcome reads confirmations/facilities.md
  Onboarding->>role_hiring_manager: ReviewWelcome: asks reviewWelcome
  role_hiring_manager-->>Onboarding: answers reviewWelcome
  Onboarding->>role_people_ops: ReviewWelcome: asks withdrawReviewWelcome
  role_people_ops-->>Onboarding: answers withdrawReviewWelcome
  Note over Onboarding: again: ReviewWelcome —changesAsked→ WriteWelcome
  Onboarding->>role_people_ops: SendTime: asks withdrawSendTime
  role_people_ops-->>Onboarding: answers withdrawSendTime
  Onboarding->>role_people_ops: Send: asks send
  role_people_ops-->>Onboarding: answers send
  Note over Onboarding: FirstDay
  Onboarding->>role_people_ops: DayOne: asks withdrawDayOne
  role_people_ops-->>Onboarding: answers withdrawDayOne
  Onboarding->>role_people_ops: AssignBuddy: asks assignBuddy
  role_people_ops-->>Onboarding: answers assignBuddy
  Onboarding->>role_buddy: Meet: asks meet
  role_buddy-->>Onboarding: answers meet
  Onboarding->>role_people_ops: ArrangeMeeting: asks arrangeMeeting
  role_people_ops-->>Onboarding: answers arrangeMeeting
  Note over Onboarding: again: AssignBuddy —assigned→ DayOne
  Note over Onboarding: again: ArrangeMeeting —arranged→ Meet
  Note over Onboarding: SurveyStage
  Onboarding->>role_new_hire: Survey: asks survey
  role_new_hire-->>Onboarding: answers survey
  Onboarding->>role_people_ops: ChaseSurvey: asks chaseSurvey
  role_people_ops-->>Onboarding: answers chaseSurvey
  Onboarding->>role_people_ops: FollowUp: asks followUp
  role_people_ops-->>Onboarding: answers followUp
  Note over Onboarding: again: ChaseSurvey —chased→ Survey
  Note over Onboarding: again: TellManager —managerTold→ SendTime
```

